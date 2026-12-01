// Backups (NFR-031, decision-8 point 5): one dated directory in the backup directory holding the database copied
// through SQLite's online backup on the server's own connection, a git bundle per repository, every other file of
// the data directory (attachments, the appearance's logo, the credentials' key, the SSH hosts), and a manifest of
// them all with their SHA-256; written under a `.partial` name and renamed once whole, so that a backup cut short is
// never taken for one. A set number is kept, the oldest removed. Made on a schedule (every `hours`, 0 for none) and
// on demand (`backup-command.ts`); each audited.
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { cp, mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { Kysely } from 'kysely'
import { withAudit } from '../audit/audit.ts'
import type { GitStore } from '../git/git-store.ts'
import type { DB } from './database-types.ts'
import { backupInto } from './database.ts'

const prefix = 'homelab-'
const partial = '.partial'
// The database and its journal, and the repositories, are copied their own ways; an import's scratch and a health
// probe's file are not data.
const copiedApart = (name: string) =>
  name === 'repositories' ||
  name.startsWith('homelab.db') ||
  name.startsWith('import-') ||
  name.startsWith('.health-probe')

// A backup's name from its time: sortable, and safe as a directory name everywhere.
export const backupName = (at: number): string =>
  `${prefix}${new Date(at)
    .toISOString()
    .replace(/\.\d+Z$/, 'Z')
    .replaceAll(':', '-')}`
const timeOf = (name: string): number =>
  Date.parse(name.slice(prefix.length).replace(/T(\d\d)-(\d\d)-(\d\d)Z$/, 'T$1:$2:$3Z'))

// The whole backups in the directory, oldest first.
export const backupsIn = async (backupDir: string): Promise<readonly string[]> =>
  (await readdir(backupDir, { withFileTypes: true }).catch(() => []))
    .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
    .map((entry) => entry.name)
    .filter((name) => !name.endsWith(partial) && !Number.isNaN(timeOf(name)))
    .toSorted()

const sha256 = async (file: string): Promise<string> => {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

// Every file under a directory, by its path from it with forward slashes.
const filesUnder = async (dir: string): Promise<readonly string[]> =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .toSorted()

export interface BackupPlace {
  readonly db: Kysely<DB>
  readonly git: Pick<GitStore, 'bundleAll'>
  readonly dataDir: string
  readonly backupDir: string
  readonly keep: number
  readonly release: string
  readonly now: () => Date
}

// One backup made, audited as the system's, and the oldest beyond `keep` removed; its name.
export const makeBackup = async ({
  db,
  git,
  dataDir,
  backupDir,
  keep,
  release,
  now,
}: BackupPlace): Promise<string> => {
  const at = now()
  const name = backupName(at.getTime())
  const into = join(backupDir, `${name}${partial}`)
  await rm(into, { recursive: true, force: true })
  await mkdir(into, { recursive: true })
  await backupInto(db, join(into, 'homelab.db'))
  const repositories = await git.bundleAll(join(into, 'repositories'))
  // The backup directory, when it is inside the data directory, is not copied into itself.
  const within = relative(resolve(dataDir), resolve(backupDir))
  const backups = within.startsWith('..') || isAbsolute(within) ? undefined : within.split(sep)[0]
  for (const entry of await readdir(dataDir, { withFileTypes: true }).catch(() => [])) {
    if (copiedApart(entry.name) || entry.name === backups) continue
    await cp(join(dataDir, entry.name), join(into, 'files', entry.name), { recursive: true })
  }
  const files = await Promise.all(
    (await filesUnder(into)).map(async (path) => ({
      path,
      bytes: (await stat(join(into, path))).size,
      sha256: await sha256(join(into, path)),
    })),
  )
  await writeFile(
    join(into, 'manifest.json'),
    `${JSON.stringify({ format: 1, release, createdAt: at.toISOString(), repositories, files }, null, 2)}\n`,
  )
  await rename(into, join(backupDir, name))
  await withAudit(
    db,
    async () => Promise.resolve(),
    () => ({
      actor: { member: 'system' },
      action: 'backup.make',
      target: { kind: 'backup', id: name },
      outcome: 'done',
    }),
    now,
  )
  const all = await backupsIn(backupDir)
  for (const old of all.slice(0, Math.max(0, all.length - keep)))
    await rm(join(backupDir, old), { recursive: true, force: true })
  return name
}

// A backup made when the newest is `hours` old or there is none, one at a time; nothing when `hours` is 0. Called
// every minute by the server (AC-NFR-031-2).
export const backupSchedule = (place: BackupPlace, hours: number) => {
  let running: Promise<unknown> | undefined
  return async (): Promise<string | undefined> => {
    if (hours === 0 || running !== undefined) return undefined
    const newest = (await backupsIn(place.backupDir)).at(-1)
    if (newest !== undefined && place.now().getTime() - timeOf(newest) < hours * 3_600_000)
      return undefined
    const made = makeBackup(place)
    running = made
    try {
      return await made
    } finally {
      running = undefined
    }
  }
}
