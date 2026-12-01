// Starts the server; refuses to start on a configuration that is incomplete or not valid (NFR-040).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import packageJson from '../package.json' with { type: 'json' }
import { ConfigError, loadConfig, type Config } from './config/config.ts'

let config: Config
try {
  config = loadConfig(process.env, (path) => readFileSync(path, 'utf8'))
} catch (error: unknown) {
  if (!(error instanceof ConfigError)) throw error
  console.error(error.message)
  process.exit(1)
}

// The server's modules loaded once the configuration is known to be whole: a configuration refused is said at
// once, not after the whole server is read (task-81).
const { buildApp } = await import('./app.ts')
const { gitIsRecentEnough, gitVersion } = await import('./git/git-store.ts')
const { secureDataDir } = await import('./storage/data-dir.ts')
const { DatabaseNewerError, migrate, openDatabase, upgrading } =
  await import('./storage/database.ts')
const { makeBackup } = await import('./storage/backup.ts')
const { migrations } = await import('./storage/migrations/index.ts')

// Start order (decision-8 point 6): configuration, the data directory closed to other users (AC-NFR-014-2) and
// git checked, except in the desktop app (decision-25 point 1), a backup when this release upgrades the database,
// migrations, then listening.
if ((await secureDataDir(config.dataDir)).tightened)
  console.warn('the data directory was open to other users: it is now closed to them')
const git = await gitVersion().catch(() => 'no git')
// The desktop app starts without it: a git collection asks for it when one is made (FR-G-25).
if (!gitIsRecentEnough(git) && !config.desktop) {
  console.error(`git 2.47.3 or later is needed (found: ${git})`)
  process.exit(1)
}
const db = openDatabase(join(config.dataDir, 'homelab.db'))
// An upgrade backed up first (decision-8 point 6, NFR-032): the release before it can be put back with its data.
if (await upgrading(db, migrations)) {
  const name = await makeBackup({
    db,
    git: (await import('./git/git-store.ts')).gitStore({
      root: join(config.dataDir, 'repositories'),
      committer: config.gitCommitter,
    }),
    dataDir: config.dataDir,
    backupDir: config.backupDir,
    keep: config.backupKeep,
    release: packageJson.version,
    now: () => new Date(),
  })
  console.info(`backed up before the upgrade: ${name}`)
}
try {
  await migrate(db, migrations)
} catch (error: unknown) {
  // A database from a newer release is named and refused, never changed (decision-8 point 6).
  if (!(error instanceof DatabaseNewerError)) throw error
  console.error(error.message)
  process.exit(1)
}
const app = await buildApp({ config, release: packageJson.version, db })
await app.listen({ host: config.host, port: config.port })

// An orderly stop, on a container's or a service's stop and on Ctrl+C (AC-NFR-030-2): no new connection, every
// open document stored, versioned and committed, then the database closed; within the ten seconds a container
// stop allows, or the process ends anyway.
const stop = async () => {
  setTimeout(() => {
    console.error('the server did not stop in time')
    process.exit(1)
  }, 9000).unref()
  await app.close()
  await db.destroy()
  process.exit(0)
}
process.once('SIGTERM', () => {
  void stop()
})
process.once('SIGINT', () => {
  void stop()
})
// Started by the desktop app, the same stop when the app lets go of it (decision-31): on Windows a parent has no
// signal to send that the server could catch.
process.once('disconnect', () => {
  void stop()
})
