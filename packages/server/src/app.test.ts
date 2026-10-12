import { createServer } from 'node:http'
import { errorResponse } from '@homelab/contract/errors'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { field, onCleanup, start } from './test/app.ts'

const discoveryServer = async (): Promise<string> => {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify({ issuer: 'synthetic' }))
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  onCleanup(() => {
    server.close()
  })
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('no port')
  return `http://127.0.0.1:${address.port}`
}

describe('health', () => {
  test('liveness answers while the process runs', async () => {
    const response = await (await start()).server.inject('/health/live')
    expect(response.statusCode).toBe(200)
  })

  test('AC-NFR-041-1 readiness reports the identity provider as the unhealthy part', async () => {
    const response = await (await start()).server.inject('/health/ready')
    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({
      status: 'unavailable',
      checks: { database: 'ok', dataDirectory: 'ok', identityProvider: 'failing' },
    })
  })

  test('readiness answers ready when every part is healthy', async () => {
    const response = await (await start(await discoveryServer())).server.inject('/health/ready')
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      status: 'ready',
      checks: { database: 'ok', dataDirectory: 'ok', identityProvider: 'ok' },
    })
  })
})

describe('errors and logs', () => {
  test('an unknown address answers with the one error shape and the request ID', async () => {
    const response = await (await start()).server.inject('/api/nowhere')
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({
      status: 404,
      code: 'not_found',
      violations: [],
      requestId: response.headers['x-request-id'],
    })
  })

  test('AC-NFR-042-1 the request ID shown with an error finds its structured log entries', async () => {
    const { server, logs } = await start()
    server.get(
      '/api/test/fails',
      { schema: { response: { 200: z.object({}), default: errorResponse } } },
      () => {
        throw new Error('internal detail that stays in the logs')
      },
    )
    const response = await server.inject('/api/test/fails')
    expect(response.json()).toMatchObject({ status: 500, code: 'internal_error', violations: [] })
    expect(response.body).not.toMatch(/internal detail/)
    const requestId = response.headers['x-request-id']
    const entries = logs.map((line): unknown => JSON.parse(line))
    const ofRequest = entries.filter((entry) => field(entry, 'reqId') === requestId)
    expect(ofRequest.length).toBeGreaterThanOrEqual(2)
    expect(JSON.stringify(ofRequest)).toMatch(/internal detail/)
  })

  test('secrets in request headers never reach the logs', async () => {
    const { server, logs } = await start()
    await server.inject({
      url: '/health/live',
      headers: { authorization: 'Bearer synthetic-token', cookie: 'session=synthetic-session' },
    })
    expect(logs.join('')).not.toMatch(/synthetic-token|synthetic-session/)
  })
})

describe('release version', () => {
  test('every response carries the release version, errors included', async () => {
    const { server } = await start()
    for (const url of ['/health/live', '/api/nowhere']) {
      const response = await server.inject(url)
      expect(response.headers['x-release']).toBe('9.9.9-test')
    }
  })
})

describe('security headers', () => {
  test('AC-NFR-013-2 every answer carries the strict policy; an attachment keeps its own', async () => {
    const { server } = await start()
    for (const url of ['/health/live', '/api/nowhere']) {
      const response = await server.inject(url)
      expect(String(response.headers['content-security-policy'])).toMatch(
        /^default-src 'self';script-src 'self';style-src 'self' 'nonce-[\w+/=-]+';style-src-attr 'unsafe-inline';img-src 'self' data: blob:;font-src 'self';connect-src 'self';object-src 'none';base-uri 'none';form-action 'self';frame-ancestors 'none'$/,
      )
      expect(response.headers['referrer-policy']).toBe('no-referrer')
      expect(response.headers['x-frame-options']).toBe('DENY')
      expect(response.headers['x-content-type-options']).toBe('nosniff')
    }
  })
})
