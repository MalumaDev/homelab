import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  const idp = await identityProvider()
  const { server, db } = await start(idp.issuer, settings)
  return { idp, server, db }
}

describe('sign-in', () => {
  test('AC-A-01-1 a page asked with no session leads to the provider with PKCE, state and nonce', async () => {
    const { idp, server } = await setUp()
    const page = await server.inject('/collections')
    expect(page.statusCode).toBe(302)
    expect(page.headers.location).toBe('/auth/login?returnTo=%2Fcollections')
    const login = await server.inject('/auth/login')
    const target = new URL(String(login.headers.location))
    expect(target.origin).toBe(idp.issuer)
    expect(target.searchParams.get('response_type')).toBe('code')
    expect(target.searchParams.get('code_challenge_method')).toBe('S256')
    expect(target.searchParams.get('code_challenge')).toMatch(/^[\w-]{43}$/)
    expect(target.searchParams.get('state')).toBeTruthy()
    expect(target.searchParams.get('nonce')).toBeTruthy()
  })

  test('the page shown once signed out opens without a session, with the way back in (FR-A-05, FR-G-19)', async () => {
    const { server } = await setUp()
    const page = await server.inject('/signed-out')
    expect(page.headers.location).toBeUndefined()
  })

  test('AC-A-01-2 there is no other way to sign in', async () => {
    const { server, db } = await setUp()
    const attempt = await server.inject({
      method: 'POST',
      url: '/auth/login',
      body: { username: 'someone', password: 'guess' },
    })
    expect(attempt.statusCode).toBe(404)
    expect(attempt.cookies).toEqual([])
    expect((await server.inject('/auth/ways')).json()).toEqual({ provider: true, password: false })
    // Local accounts are off unless switched on (FR-A-02).
    const password = await server.inject({
      method: 'POST',
      url: '/auth/password',
      body: { username: 'someone', password: 'a long enough guess' },
    })
    expect(password.statusCode).toBe(404)
    const columns = await sql<{
      name: string
    }>`select name from pragma_table_info('members')`.execute(db)
    expect(columns.rows.map((column) => column.name).join(' ')).not.toMatch(/password|hash|secret/)
  })

  test('a signed-in member is known to the API, and the sign-in is in the audit', async () => {
    const { idp, server, db } = await setUp()
    idp.accounts.set('sub-ada', { name: 'Ada Example', email: 'ada@example.test', groups: [] })
    const { callback, session } = await signIn(server, idp, 'sub-ada')
    expect(callback.statusCode).toBe(302)
    expect(callback.headers.location).toBe('/')
    const answer = await me(server, session?.value)
    expect(answer.json()).toMatchObject({
      name: 'Ada Example',
      email: 'ada@example.test',
      isAdmin: false,
      // No password of the system's to change (FR-A-22).
      hasPassword: false,
    })
    const audit = await db.selectFrom('audit').select(['action', 'outcome']).execute()
    expect(audit).toEqual([{ action: 'member.sign-in', outcome: 'done' }])
  })

  test('AC-A-03-1 with no display name or username the e-mail is the name, and with no e-mail the subject', async () => {
    const { idp, server } = await setUp()
    idp.accounts.set('sub-mail', { email: 'only-mail@example.test' })
    idp.accounts.set('sub-bare', {})
    const withMail = await signIn(server, idp, 'sub-mail')
    expect((await me(server, withMail.session?.value)).json()).toMatchObject({
      name: 'only-mail@example.test',
    })
    const bare = await signIn(server, idp, 'sub-bare')
    expect((await me(server, bare.session?.value)).json()).toMatchObject({ name: 'sub-bare' })
  })

  test('AC-A-03-2 a member removed from a group at the provider loses its access at the next sign-in', async () => {
    const { idp, server } = await setUp()
    idp.accounts.set('sub-grace', { name: 'Grace', groups: ['kb-admins'] })
    const before = await signIn(server, idp, 'sub-grace')
    expect((await me(server, before.session?.value)).json()).toMatchObject({ isAdmin: true })
    idp.accounts.set('sub-grace', { name: 'Grace', groups: [] })
    const after = await signIn(server, idp, 'sub-grace')
    expect((await me(server, after.session?.value)).json()).toMatchObject({ isAdmin: false })
  })

  test('a callback whose state does not match the sign-in started in this browser is refused', async () => {
    const { idp, server } = await setUp()
    idp.accounts.set('sub-eve', { name: 'Eve' })
    const login = await server.inject('/auth/login')
    const back = new URL(await idp.authorize(String(login.headers.location), 'sub-eve'))
    const forged = await server.inject({
      url: `${back.pathname}${back.search}`,
      cookies: { homelab_sign_in: 'another-browser' },
    })
    expect(forged.statusCode).toBe(400)
    expect(forged.cookies.find((cookie) => cookie.name === 'homelab_session')).toBeUndefined()
  })

  test('without a session the API answers 401', async () => {
    const { server } = await setUp()
    expect((await me(server, undefined)).statusCode).toBe(401)
  })
})

describe('transport security', () => {
  test('AC-NFR-010-1 plain HTTP is sent to HTTPS, and the session cookie is secure, HTTP-only and same-site', async () => {
    const { idp, server } = await setUp({ HOMELAB_TRUSTED_PROXIES: '127.0.0.1' })
    const plain = await server.inject({
      url: '/collections?x=1',
      headers: { 'x-forwarded-proto': 'http' },
    })
    expect(plain.statusCode).toBe(301)
    expect(plain.headers.location).toBe('https://kb.example.test/collections?x=1')
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { session } = await signIn(server, idp, 'sub-ada', { 'x-forwarded-proto': 'https' })
    expect(session).toMatchObject({ secure: true, httpOnly: true, sameSite: 'Lax', path: '/' })
  })

  test('a forwarded header from an address that is not a trusted proxy is ignored', async () => {
    const { server } = await setUp({ HOMELAB_TRUSTED_PROXIES: '10.0.0.1' })
    const claimsHttps = { 'x-forwarded-proto': 'https' }
    const untrusted = await server.inject({
      url: '/collections',
      remoteAddress: '192.0.2.7',
      headers: claimsHttps,
    })
    expect(untrusted.statusCode).toBe(301)
    const trusted = await server.inject({
      url: '/collections',
      remoteAddress: '10.0.0.1',
      headers: claimsHttps,
    })
    expect(trusted.statusCode).not.toBe(301)
  })
})
