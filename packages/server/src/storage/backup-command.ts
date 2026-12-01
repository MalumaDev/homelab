// A backup made now, beside the running server or with it stopped (NFR-031, AC-NFR-031-2): the same settings as the
// server, the same backup as its schedule makes. In the container: `docker exec <container> node
// packages/server/src/storage/backup-command.ts`; it prints the backup's name.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import packageJson from '../../package.json' with { type: 'json' }
import { ConfigError, loadConfig, type Config } from '../config/config.ts'
import { gitStore } from '../git/git-store.ts'
import { makeBackup } from './backup.ts'
import { openDatabase } from './database.ts'

let config: Config
try {
  config = loadConfig(process.env, (path) => readFileSync(path, 'utf8'))
} catch (error: unknown) {
  if (!(error instanceof ConfigError)) throw error
  console.error(error.message)
  process.exit(1)
}
const file = join(config.dataDir, 'homelab.db')
if (!existsSync(file)) {
  console.error(`no database in ${config.dataDir}: the server has not started there yet`)
  process.exit(1)
}
const db = openDatabase(file)
try {
  console.info(
    await makeBackup({
      db,
      git: gitStore({ root: join(config.dataDir, 'repositories'), committer: config.gitCommitter }),
      dataDir: config.dataDir,
      backupDir: config.backupDir,
      keep: config.backupKeep,
      release: packageJson.version,
      now: () => new Date(),
    }),
  )
} finally {
  await db.destroy()
}
