// Starts the server; refuses to start on a configuration that is incomplete or not valid (NFR-040).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import packageJson from '../package.json' with { type: 'json' }
import { buildApp } from './app.ts'
import { gitIsRecentEnough, gitVersion } from './git/git-store.ts'
import { ConfigError, loadConfig, type Config } from './config/config.ts'
import { secureDataDir } from './storage/data-dir.ts'
import { migrate, openDatabase } from './storage/database.ts'
import { migrations } from './storage/migrations/index.ts'

let config: Config
try {
  config = loadConfig(process.env, (path) => readFileSync(path, 'utf8'))
} catch (error: unknown) {
  if (!(error instanceof ConfigError)) throw error
  console.error(error.message)
  process.exit(1)
}

// Start order (decision-8 point 6): configuration, the data directory closed to other users (AC-NFR-014-2) and
// git checked (decision-25 point 1), migrations, then listening. The backup before migrations arrives with
// backups (S10).
if ((await secureDataDir(config.dataDir)).tightened)
  console.warn('the data directory was open to other users: it is now closed to them')
const git = await gitVersion().catch(() => 'no git')
if (!gitIsRecentEnough(git)) {
  console.error(`git 2.47.3 or later is needed (found: ${git})`)
  process.exit(1)
}
const db = openDatabase(join(config.dataDir, 'homelab.db'))
await migrate(db, migrations)
const app = await buildApp({ config, release: packageJson.version, db })
await app.listen({ host: config.host, port: config.port })
