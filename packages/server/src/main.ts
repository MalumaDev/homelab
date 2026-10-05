// Starts the server; refuses to start on a configuration that is incomplete or not valid (NFR-040).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import packageJson from '../package.json' with { type: 'json' }
import { buildApp } from './app.ts'
import { ConfigError, loadConfig, type Config } from './config/config.ts'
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

// Start order (decision-8 point 6): configuration, migrations, then listening. The backup before
// migrations arrives with backups (S10).
const db = openDatabase(join(config.dataDir, 'homelab.db'))
await migrate(db, migrations)
const app = await buildApp({ config, release: packageJson.version, db })
await app.listen({ host: config.host, port: config.port })
