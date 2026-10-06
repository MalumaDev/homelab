import { errorResponse } from '@homelab/contract/errors'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { start } from './test/app.ts'

const changing = async () => {
  const { server } = await start()
  server.post(
    '/api/test/change',
    { schema: { response: { 200: z.object({ done: z.boolean() }), default: errorResponse } } },
    () => ({ done: true }),
  )
  return server
}

const post = async (
  server: Awaited<ReturnType<typeof changing>>,
  headers: Readonly<Record<string, string>>,
) =>
  server.inject({
    method: 'POST',
    url: '/api/test/change',
    headers,
    cookies: { homelab_session: 's' },
  })

describe('cross-site request forgery', () => {
  test('AC-NFR-011-1 a request from another site that changes state is refused', async () => {
    const server = await changing()
    const crossSite = await post(server, {
      'sec-fetch-site': 'cross-site',
      origin: 'https://evil.example.test',
    })
    expect(crossSite.statusCode).toBe(403)
    expect(crossSite.json()).toMatchObject({ code: 'forbidden' })
    expect((await post(server, { 'sec-fetch-site': 'same-site' })).statusCode).toBe(403)
  })

  test('AC-NFR-011-1 without Fetch Metadata, an Origin of another site is refused', async () => {
    const server = await changing()
    expect((await post(server, { origin: 'https://evil.example.test' })).statusCode).toBe(403)
  })

  test('requests from the system itself still pass', async () => {
    const server = await changing()
    expect((await post(server, { 'sec-fetch-site': 'same-origin' })).statusCode).toBe(200)
    expect((await post(server, { origin: 'https://kb.example.test' })).statusCode).toBe(200)
    // Not a browser: no ambient cookie to abuse in the first place (agents, git hosts).
    expect((await post(server, {})).statusCode).toBe(200)
  })
})

describe('sign-in limit', () => {
  test('AC-NFR-012-1 one address over the sign-in limit is refused with the time to wait; others are not', async () => {
    const { server } = await start(undefined, { HOMELAB_SIGN_IN_LIMIT: '3' })
    const from = async (address: string) =>
      server.inject({ url: '/auth/login', remoteAddress: address })
    for (let attempt = 0; attempt < 3; attempt++)
      expect((await from('192.0.2.10')).statusCode).not.toBe(429)
    const over = await from('192.0.2.10')
    expect(over.statusCode).toBe(429)
    expect(over.json()).toMatchObject({ code: 'too_many_requests' })
    expect(Number(over.headers['retry-after'])).toBeGreaterThan(0)
    expect((await from('192.0.2.20')).statusCode).not.toBe(429)
  })
})
