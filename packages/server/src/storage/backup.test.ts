import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { gitStore } from '../git/git-store.ts'
import { dataDir, database } from '../test/app.ts'
import { backupSchedule, backupsIn, makeBackup } from './backup.ts'
import { openDatabase } from './database.ts'

const committer = { name: 'homelab', email: 'homelab@example.test' }

// A data directory with a database, a git collection's repository, an attachment and the credentials' key; the
// clock set by the test.
const workspace = async () => {
  const dir = dataDir()
  const db = await database(dir)
  const git = gitStore({ root: join(dir, 'repositories'), committer })
  await git.create('collection-1')
  await mkdir(join(dir, 'attachments'))
  await writeFile(join(dir, 'attachments', 'attachment-1'), 'synthetic bytes')
  await writeFile(join(dir, 'credentials.key'), 'synthetic key')
  let clock = Date.parse('2026-12-01T00:00:00Z')
  const now = () => new Date(clock)
  const place = {
    db,
    git,
    dataDir: dir,
    backupDir: join(dir, 'backups'),
    keep: 7,
    release: '9.9.9-test',
    now,
  }
  const advance = (hours: number) => {
    clock += hours * 3_600_000
  }
  return { dir, db, place, advance }
}

// A day passing an hour at a time, the schedule asked each hour as the server asks it each minute.
const aDay = async (tick: () => Promise<unknown>, advance: (hours: number) => void) => {
  for (let hour = 0; hour < 24; hour++) {
    await tick()
    advance(1)
  }
}

describe('backups', () => {
  test('a backup holds the database, a bundle per repository and every other file, each with its checksum', async () => {
    const { db, place } = await workspace()
    const name = await makeBackup(place)
    const into = join(place.backupDir, name)
    const manifest: unknown = JSON.parse(await readFile(join(into, 'manifest.json'), 'utf8'))
    expect(manifest).toMatchObject({
      format: 1,
      release: '9.9.9-test',
      repositories: ['collection-1'],
    })
    const paths = z
      .object({ files: z.array(z.object({ path: z.string() })) })
      .parse(manifest)
      .files.map((file) => file.path)
    expect(paths).toEqual(
      expect.arrayContaining([
        'homelab.db',
        'repositories/collection-1.bundle',
        'files/attachments/attachment-1',
        'files/credentials.key',
      ]),
    )
    // The backups are not backed up into themselves.
    expect(paths.some((path) => path.startsWith('files/backups'))).toBe(false)
    // Verified from inside an empty repository: Debian's git 2.47, in the image, needs one to verify a bundle; 2.52 does not.
    const verifier = await mkdtemp(join(tmpdir(), 'homelab-verify-'))
    execFileSync('git', ['init', '--quiet', verifier])
    execFileSync('git', ['bundle', 'verify', join(into, 'repositories', 'collection-1.bundle')], {
      cwd: verifier,
      stdio: 'ignore',
    })
    const copy = openDatabase(join(into, 'homelab.db'))
    const audited = await db
      .selectFrom('audit')
      .select(['action', 'actor_member', 'target_id'])
      .execute()
    expect(audited).toEqual([{ action: 'backup.make', actor_member: 'system', target_id: name }])
    expect(await copy.selectFrom('members').select('id').execute()).toEqual([])
    await copy.destroy()
  })

  test('AC-NFR-031-2 by default one backup a day; every 6 hours four; turned off none, and one made by hand still', async () => {
    const daily = await workspace()
    await aDay(backupSchedule(daily.place, 24), daily.advance)
    expect(await backupsIn(daily.place.backupDir)).toHaveLength(1)

    const often = await workspace()
    await aDay(backupSchedule(often.place, 6), often.advance)
    expect(await backupsIn(often.place.backupDir)).toHaveLength(4)

    const off = await workspace()
    await aDay(backupSchedule(off.place, 0), off.advance)
    expect(await backupsIn(off.place.backupDir)).toHaveLength(0)
    await makeBackup(off.place)
    expect(await backupsIn(off.place.backupDir)).toHaveLength(1)
  })

  test('the oldest beyond the number kept are removed, and a backup cut short is never one', async () => {
    const { place, advance } = await workspace()
    const kept = { ...place, keep: 2 }
    const names: string[] = []
    for (let each = 0; each < 3; each++) {
      names.push(await makeBackup(kept))
      advance(1)
    }
    await mkdir(join(place.backupDir, 'homelab-2026-12-02T00-00-00Z.partial'))
    expect(await backupsIn(place.backupDir)).toEqual(names.slice(1))
    expect(await readdir(place.backupDir)).toContain('homelab-2026-12-02T00-00-00Z.partial')
  })
})
