// The system as the end-to-end tests meet it: the development identity provider and the server with
// the built client, on a fresh data directory (testing.md §2). Started by playwright.config.ts.
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import packageJson from '../packages/server/package.json' with { type: 'json' }
import { buildApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config/config.ts'
import { migrate, openDatabase } from '../packages/server/src/storage/database.ts'
import { migrations } from '../packages/server/src/storage/migrations/index.ts'
import { developmentAccounts, startProvider } from '../packages/server/src/test/oidc-provider.ts'

export const appPort = 8180
const idpPort = 9180
const publicUrl = `http://localhost:${appPort}`

await startProvider({
  port: idpPort,
  publicUrl,
  accounts: developmentAccounts,
  signInAs: () => undefined,
})

// The directory playwright.config.ts made, for the tests that change files outside the system.
const dataDir = process.env['E2E_DATA_DIR'] ?? mkdtempSync(join(tmpdir(), 'homelab-e2e-'))
const config = loadConfig(
  {
    HOMELAB_PUBLIC_URL: publicUrl,
    HOMELAB_DATA_DIR: dataDir,
    HOMELAB_HOST: '127.0.0.1',
    HOMELAB_PORT: String(appPort),
    HOMELAB_LOG_LEVEL: 'warn',
    HOMELAB_OIDC_ISSUER: `http://127.0.0.1:${idpPort}`,
    HOMELAB_OIDC_CLIENT_ID: 'homelab',
    HOMELAB_OIDC_CLIENT_SECRET: 'synthetic-secret',
    HOMELAB_OIDC_ADMIN_GROUP: 'kb-admins',
    // Every browser of every project signs in from this one address.
    HOMELAB_SIGN_IN_LIMIT: '1000',
    HOMELAB_IMPORT_RATE: '1000',
    HOMELAB_COLLAB_RATE: '10000',
  },
  (path) => readFileSync(path, 'utf8'),
)
const db = openDatabase(join(dataDir, 'homelab.db'))
await migrate(db, migrations)
const app = await buildApp({ config, release: packageJson.version, db })
await app.listen({ host: config.host, port: config.port })
