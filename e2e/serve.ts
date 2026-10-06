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
import { startProvider, type Account } from '../packages/server/src/test/oidc-provider.ts'

export const appPort = 8180
const idpPort = 9180
const publicUrl = `http://localhost:${appPort}`

const accounts = new Map<string, Account>([
  ['ada', { name: 'Ada Example', email: 'ada@example.test', groups: ['staff'] }],
  ['grace', { name: 'Grace Example', email: 'grace@example.test', groups: ['kb-admins'] }],
  // Only the language test signs in as Carla, so that her choice changes no other test.
  ['carla', { name: 'Carla Example', email: 'carla@example.test', groups: ['staff'] }],
])
await startProvider({ port: idpPort, publicUrl, accounts, signInAs: () => undefined })

const dataDir = mkdtempSync(join(tmpdir(), 'homelab-e2e-'))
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
  },
  (path) => readFileSync(path, 'utf8'),
)
const db = openDatabase(join(dataDir, 'homelab.db'))
await migrate(db, migrations)
const app = await buildApp({ config, release: packageJson.version, db })
await app.listen({ host: config.host, port: config.port })
