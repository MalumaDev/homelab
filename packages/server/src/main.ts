// Starts the server; refuses to start on a configuration that is incomplete or not valid (NFR-040).
import { readFileSync } from 'node:fs'
import packageJson from '../package.json' with { type: 'json' }
import { buildApp } from './app.ts'
import { ConfigError, loadConfig, type Config } from './config/config.ts'

let config: Config
try {
  config = loadConfig(process.env, (path) => readFileSync(path, 'utf8'))
} catch (error: unknown) {
  if (!(error instanceof ConfigError)) throw error
  console.error(error.message)
  process.exit(1)
}

const app = await buildApp({ config, release: packageJson.version })
await app.listen({ host: config.host, port: config.port })
