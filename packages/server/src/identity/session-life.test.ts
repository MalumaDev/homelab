import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

const clock = () => {
  let current = new Date('2026-10-06T08:00:00.000Z')
  return {
    now: () => current,
    advance: (minutes: number) => {
      current = new Date(current.getTime() + minutes * 60_000)
    },
  }
}

const setUp = async () => {
  const idp = await identityProvider()
  idp.accounts.set('sub-ada', { name: 'Ada' })
  const time = clock()
  const { server, db } = await start(idp.issuer, {}, time.now)
  return { idp, server, db, time }
}

describe('session life', () => {
  test('AC-A-04-1 a session older than its configured time asks to sign in again', async () => {
    const { idp, server, time } = await setUp()
    const { session } = await signIn(server, idp, 'sub-ada')
    time.advance(8 * 60 - 1)
    expect((await me(server, session?.value)).statusCode).toBe(200)
    time.advance(2)
    expect((await me(server, session?.value)).statusCode).toBe(401)
    const page = await server.inject({
      url: '/collections',
      cookies: { homelab_session: session?.value ?? '' },
    })
    expect(page.headers.location).toMatch(/^\/auth\/login/)
  })

  test('AC-A-04-2 a sign-in started from a page returns to it', async () => {
    const { idp, server } = await setUp()
    const { callback } = await signIn(server, idp, 'sub-ada', {}, '/documents/d1?view=outline')
    expect(callback.headers.location).toBe('/documents/d1?view=outline')
  })

  test('AC-A-04-2 a return address outside the system leads to the home page', async () => {
    const { idp, server } = await setUp()
    for (const outside of [
      'https://evil.example.test/x',
      '//evil.example.test/x',
      '/\\evil.example.test',
    ]) {
      const { callback } = await signIn(
        server,
        idp,
        'sub-ada',
        {},
        `/auth/login?returnTo=${encodeURIComponent(outside)}`,
      )
      expect(callback.headers.location).toBe('/')
    }
  })

  test('AC-A-05-1 after sign-out the next request has no session, and the provider is not called', async () => {
    const { idp, server, db } = await setUp()
    const { session } = await signIn(server, idp, 'sub-ada')
    const calls = idp.requests()
    const out = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: { homelab_session: session?.value ?? '' },
    })
    expect(out.statusCode).toBe(204)
    expect(out.cookies.find((cookie) => cookie.name === 'homelab_session')?.value).toBe('')
    expect((await me(server, session?.value)).statusCode).toBe(401)
    expect(idp.requests()).toBe(calls)
    const audit = await db.selectFrom('audit').select('action').execute()
    expect(audit.map((entry) => entry.action)).toEqual(['member.sign-in', 'member.sign-out'])
  })

  test('signing out with no live session records nothing', async () => {
    const { server, db } = await setUp()
    const out = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      cookies: { homelab_session: 'forged' },
    })
    expect(out.statusCode).toBe(204)
    expect(await db.selectFrom('audit').select('action').execute()).toEqual([])
  })

  test('after signing out, the next sign-in asks the provider to show its login again', async () => {
    const { server } = await setUp()
    const fresh = await server.inject('/auth/login?prompt=login')
    expect(new URL(String(fresh.headers.location)).searchParams.get('prompt')).toBe('login')
    const usual = await server.inject('/auth/login')
    expect(new URL(String(usual.headers.location)).searchParams.has('prompt')).toBe(false)
  })
})
