import { execFileSync } from 'node:child_process'
import { appendFile, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sql, type Kysely } from 'kysely'
import { describe, expect, test } from 'vitest'
import { gitStore } from '../git/git-store.ts'
import { dataDir, database, field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'
import { makeBackup } from './backup.ts'
import type { DB } from './database-types.ts'
import { migrate, openDatabase, upgrading } from './database.ts'
import { migrations } from './migrations/index.ts'
import { RestoreRefused, restoreBackup } from './restore.ts'

const committer = { name: 'homelab', email: 'homelab@example.test' }
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
  'base64',
)

// How many rows each table holds: the same before a backup and after its restore.
const counted = async (db: Kysely<DB>, names: readonly string[]) => {
  const rows: Record<string, number> = {}
  for (const table of names)
    rows[table] =
      (await sql<{ n: number }>`select count(*) as n from ${sql.table(table)}`.execute(db)).rows[0]
        ?.n ?? 0
  return rows
}
// A repository's current commit.
const head = (repo: string) =>
  execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const tables = [
  'documents',
  'comments',
  'attachments',
  'audit',
  'git_bindings',
  'collections',
  'members',
]

describe('restore', () => {
  test('AC-NFR-031-1 a workspace with both storages, comments, attachments, audit and bindings is restored whole on a clean server within the hour', async () => {
    const { as, call, db, dataDir: dir, open, server } = await team()
    const gitCollection = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', {
        name: 'Runbooks',
        kind: 'shared',
        storage: 'git',
      }),
    )
    const gitDocument = idOf(
      await call(as('sub-admin'), 'POST', `/api/collections/${gitCollection}/documents`, {
        title: 'Restart the services',
      }),
    )
    await call(as('sub-writer'), 'POST', `/api/documents/${open}/comments`, { text: 'Checked.' })
    const attachment = String(
      field(
        (
          await server.inject({
            method: 'PUT',
            url: `/api/documents/${open}/attachments?name=chart.png`,
            cookies: { homelab_session: as('sub-writer') },
            headers: { 'content-type': 'application/octet-stream' },
            payload: png,
          })
        ).json(),
        'id',
      ),
    )
    const writer = await db
      .selectFrom('members')
      .select('id')
      .where('subject', '=', 'sub-writer')
      .executeTakeFirstOrThrow()
    await db
      .insertInto('git_bindings')
      .values({
        id: 'binding-1',
        collection_id: gitCollection,
        document_id: null,
        address: 'https://git.example.test/runbooks.git',
        branch: 'main',
        folder: '',
        git_folder: null,
        git_head: null,
        credential_id: null,
        hook_secret: 'synthetic-hook-secret',
        created_at: new Date().toISOString(),
        created_by: writer.id,
        called_at: null,
        error: null,
        fetched_at: null,
        pushed_at: null,
      })
      .execute()
    const before = await counted(db, tables)
    const git = gitStore({ root: join(dir, 'repositories'), committer })
    const backupDir = join(dataDir(), 'backups')
    const name = await makeBackup({
      db,
      git,
      dataDir: dir,
      backupDir,
      keep: 7,
      release: '9.9.9-test',
      now: () => new Date(),
    })

    const clean = join(dataDir(), 'data')
    const started = performance.now()
    expect(await restoreBackup(join(backupDir, name), clean)).toBe('9.9.9-test')
    const took = performance.now() - started
    const restored = openDatabase(join(clean, 'homelab.db'))
    const after = await counted(restored, tables)
    await restored.destroy()
    // The backup's own audit entry is the only row the original has beyond the copy.
    expect(after).toEqual({ ...before, audit: Number(before['audit']) })
    expect(before['comments']).toBe(1)
    expect(before['git_bindings']).toBe(1)
    expect(await readFile(join(clean, 'attachments', attachment))).toEqual(png)
    // The repository as it was backed up: the server may have committed since, never rewritten.
    execFileSync('git', [
      '-C',
      join(dir, 'repositories', gitCollection),
      'cat-file',
      '-e',
      `${head(join(clean, 'repositories', gitCollection))}^{commit}`,
    ])
    expect(
      execFileSync('git', ['-C', join(clean, 'repositories', gitCollection), 'remote'], {
        encoding: 'utf8',
      }).trim(),
    ).toBe('')
    expect(gitDocument).not.toBe('')
    expect(took).toBeLessThan(3_600_000)
  })

  test('a changed backup or a data directory already in use is refused, and nothing is written', async () => {
    const dir = dataDir()
    const db = await database(dir)
    const backupDir = join(dir, 'backups')
    const git = gitStore({ root: join(dir, 'repositories'), committer })
    const name = await makeBackup({
      db,
      git,
      dataDir: dir,
      backupDir,
      keep: 7,
      release: '9.9.9-test',
      now: () => new Date(),
    })
    await expect(restoreBackup(join(backupDir, name), dir)).rejects.toThrow(RestoreRefused)
    await appendFile(join(backupDir, name, 'homelab.db'), 'changed')
    const clean = join(dataDir(), 'data')
    await expect(restoreBackup(join(backupDir, name), clean)).rejects.toThrow(
      /homelab.db is missing or changed/,
    )
    expect(await readdir(clean).catch(() => [])).toEqual([])
  })

  test('AC-NFR-032-1 a workspace on the previous release, upgraded: backed up first, and every piece of data still there', async () => {
    const dir = dataDir()
    const earlier = Object.fromEntries(Object.entries(migrations).filter(([name]) => name < '0050'))
    const db = await database(dir, earlier)
    await sql`insert into members (id, subject, display_name, created_at, last_sign_in_at)
      values ('m', 's', 'M', '2026-11-28', '2026-11-28')`.execute(db)
    await sql`insert into collections (id, name, kind, storage, created_at)
      values ('c', 'C', 'shared', 'database', '2026-11-28')`.execute(db)
    await sql`insert into documents (id, collection_id, title, created_at, created_by, updated_at, body)
      values ('d', 'c', 'Servizi', '2026-11-28', 'm', '2026-11-28', 'Riavviare')`.execute(db)
    const before = await counted(db, tables)
    expect(await upgrading(db, migrations)).toBe(true)
    const backupDir = join(dir, 'backups')
    await makeBackup({
      db,
      git: gitStore({ root: join(dir, 'repositories'), committer }),
      dataDir: dir,
      backupDir,
      keep: 7,
      release: '0.0.9-previous',
      now: () => new Date(),
    })
    await migrate(db, migrations)
    expect(await upgrading(db, migrations)).toBe(false)
    expect(await counted(db, tables)).toEqual({ ...before, audit: Number(before['audit']) + 1 })
    expect(await db.selectFrom('documents').select(['title', 'body']).execute()).toEqual([
      { title: 'Servizi', body: 'Riavviare' },
    ])
    expect(await readdir(backupDir)).toHaveLength(1)
    // A new database is no upgrade: nothing to back up.
    const fresh = openDatabase(join(dataDir(), 'fresh.db'))
    expect(await upgrading(fresh, migrations)).toBe(false)
    await fresh.destroy()
  })
})
