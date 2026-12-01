// Builds the app for tests: a temporary data directory, synthetic settings, captured logs.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach } from 'vitest'
import { buildApp } from '../app.ts'
import type { Channel } from '../content/notifications.ts'
import type { GitState } from '../git/git-store.ts'
import type { Scan } from '../git/ssh.ts'
import { loadConfig } from '../config/config.ts'
import { migrate, openDatabase } from '../storage/database.ts'
import { migrations } from '../storage/migrations/index.ts'

export const unreachable = 'http://127.0.0.1:9'

const cleanups: (() => Promise<void> | void)[] = []
// Last registered, first run: a database closes before its directory is removed.
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).toReversed()) await cleanup()
})

export const onCleanup = (cleanup: () => Promise<void> | void): void => {
  cleanups.push(cleanup)
}

export const dataDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-'))
  onCleanup(() => {
    rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

export const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

// A migrated database in its own directory, closed after the test; migrated as far as the migrations given.
export const database = async (dir = dataDir(), upTo = migrations) => {
  const db = openDatabase(join(dir, 'homelab.db'))
  onCleanup(async () => db.destroy())
  await migrate(db, upTo)
  return db
}

export const start = async (
  issuer = unreachable,
  settings: Readonly<Record<string, string>> = {},
  now: () => Date = () => new Date(),
  channels: readonly Channel[] = [],
  scanSsh?: Scan,
  gitState?: () => GitState,
) => {
  const logs: string[] = []
  const dir = dataDir()
  const db = await database(dir)
  const server = await buildApp({
    db,
    now,
    config: loadConfig(
      {
        HOMELAB_PUBLIC_URL: 'https://kb.example.test',
        HOMELAB_DATA_DIR: dir,
        HOMELAB_OIDC_ISSUER: issuer,
        HOMELAB_OIDC_CLIENT_ID: 'homelab',
        HOMELAB_OIDC_CLIENT_SECRET: 'synthetic-secret',
        HOMELAB_OIDC_ADMIN_GROUP: 'kb-admins',
        // No backup at each test's start; the backups' own tests ask for them.
        HOMELAB_BACKUP_HOURS: '0',
        ...settings,
      },
      () => '',
    ),
    release: '9.9.9-test',
    channels,
    ...(scanSsh === undefined ? {} : { scanSsh }),
    ...(gitState === undefined ? {} : { gitState }),
    logStream: {
      write: (line) => {
        logs.push(line)
      },
    },
  })
  // Closed before its database and its directory go: what it still writes, git's commits and pushes, is waited for.
  onCleanup(async () => server.close())
  return { server, logs, db, dataDir: dir }
}
