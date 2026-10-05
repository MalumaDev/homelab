import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { buildApp } from './app.ts'
import { loadConfig } from './config/config.ts'

const unreachable = 'http://127.0.0.1:9'
const cleanups: (() => void)[] = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

const dataDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-'))
  cleanups.push(() => {
    rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

const discoveryServer = async (): Promise<string> => {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify({ issuer: 'synthetic' }))
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  cleanups.push(() => {
    server.close()
  })
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('no port')
  return `http://127.0.0.1:${address.port}`
}

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const start = (issuer: string) => {
  const logs: string[] = []
  const server = buildApp({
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

describe('health', () => {
  test('liveness answers while the process runs', async () => {
    const response = await start(unreachable).server.inject('/health/live')
    expect(response.statusCode).toBe(200)
  })

  test('AC-NFR-041-1 readiness reports the identity provider as the unhealthy part', async () => {
    const response = await start(unreachable).server.inject('/health/ready')
    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({
      status: 'unavailable',
      checks: { dataDirectory: 'ok', identityProvider: 'failing' },
    })
  })

  test('readiness answers ready when every part is healthy', async () => {
    const response = await start(await discoveryServer()).server.inject('/health/ready')
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      status: 'ready',
      checks: { dataDirectory: 'ok', identityProvider: 'ok' },
    })
  })
})

describe('errors and logs', () => {
  test('an unknown address answers with the one error shape and the request ID', async () => {
    const response = await start(unreachable).server.inject('/nowhere')
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({
      status: 404,
      code: 'not_found',
      violations: [],
      requestId: response.headers['x-request-id'],
    })
  })

  test('AC-NFR-042-1 the request ID shown with an error finds its structured log entries', async () => {
    const { server, logs } = start(unreachable)
    server.get('/test/fails', () => {
      throw new Error('internal detail that stays in the logs')
    })
    const response = await server.inject('/test/fails')
    expect(response.json()).toMatchObject({ status: 500, code: 'internal_error', violations: [] })
    expect(response.body).not.toMatch(/internal detail/)
    const requestId = response.headers['x-request-id']
    const entries = logs.map((line): unknown => JSON.parse(line))
    const ofRequest = entries.filter((entry) => field(entry, 'reqId') === requestId)
    expect(ofRequest.length).toBeGreaterThanOrEqual(2)
    expect(JSON.stringify(ofRequest)).toMatch(/internal detail/)
  })

  test('secrets in request headers never reach the logs', async () => {
    const { server, logs } = start(unreachable)
    await server.inject({
      url: '/health/live',
      headers: { authorization: 'Bearer synthetic-token', cookie: 'session=synthetic-session' },
    })
    expect(logs.join('')).not.toMatch(/synthetic-token|synthetic-session/)
  })
})

describe('release version', () => {
  test('every response carries the release version, errors included', async () => {
    const { server } = start(unreachable)
    for (const url of ['/health/live', '/nowhere']) {
      const response = await server.inject(url)
      expect(response.headers['x-release']).toBe('9.9.9-test')
    }
  })
})
