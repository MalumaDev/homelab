// Builds the app for tests: a temporary data directory, synthetic settings, captured logs.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach } from 'vitest'
import { buildApp } from '../app.ts'
import { loadConfig } from '../config/config.ts'

export const unreachable = 'http://127.0.0.1:9'

const cleanups: (() => void)[] = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

export const onCleanup = (cleanup: () => void): void => {
  cleanups.push(cleanup)
}

const dataDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-'))
  onCleanup(() => {
    rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

export const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

export const start = async (issuer = unreachable) => {
  const logs: string[] = []
  const server = await buildApp({
    config: loadConfig(
      {
        HOMELAB_PUBLIC_URL: 'https://kb.example.test',
        HOMELAB_DATA_DIR: dataDir(),
        HOMELAB_OIDC_ISSUER: issuer,
        HOMELAB_OIDC_CLIENT_ID: 'homelab',
        HOMELAB_OIDC_CLIENT_SECRET: 'synthetic-secret',
        HOMELAB_OIDC_ADMIN_GROUP: 'kb-admins',
      },
      () => '',
    ),
    release: '9.9.9-test',
    logStream: {
      write: (line) => {
        logs.push(line)
      },
    },
  })
  return { server, logs }
}
