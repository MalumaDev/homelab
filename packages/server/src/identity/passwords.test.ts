import { describe, expect, test } from 'vitest'
import { field, start } from '../test/app.ts'
import { identityProvider, signIn as oidcSignIn } from '../test/identity-provider.ts'
import { makeAccount } from './passwords.ts'

const right = 'correct horse battery staple'

// The session a sign-in answered with.
const session = ({
  cookies,
}: {
  readonly cookies: readonly { readonly name: string; readonly value: string }[]
}) => cookies.find((cookie) => cookie.name === 'homelab_session')?.value ?? ''

// Local accounts switched on, with or without the provider, on a clock the test moves; one member and one
// administrator with accounts.
const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  let at = new Date('2026-11-25T09:00:00.000Z')
  const idp = await identityProvider()
  const context = await start(idp.issuer, { HOMELAB_LOCAL_ACCOUNTS: 'true', ...settings }, () => at)
  const { server, db } = context
  const nina = await makeAccount(db, {
    username: 'Nina',
    name: 'Nina Example',
    groups: ['writers'],
    password: right,
  })
  const admin = await makeAccount(db, {
    username: 'root',
    name: 'Root Example',
    groups: ['kb-admins'],
    password: 'another long password',
  })
  const signIn = async (username: string, password: string) =>
    server.inject({ method: 'POST', url: '/auth/password', body: { username, password } })
  const me = async (token: string) =>
    server.inject({ url: '/api/me', cookies: { homelab_session: token } })
  const later = (minutes: number) => {
    at = new Date(at.getTime() + minutes * 60_000)
  }
  return { ...context, nina, admin, signIn, me, later }
}

// Sign-in with a local account's password (FR-A-01, FR-A-02, FR-A-22, FR-A-24; decision-29).
describe('local accounts', () => {
  test('AC-A-02-2 with both ways on, a local account signs in beside the provider, its groups making it what they make it', async () => {
    const { server, signIn, me, db } = await setUp()
    expect((await server.inject('/auth/login')).statusCode).toBe(302)
    // The sign-in page offers both: a page asked with no session leads to it, not to the provider.
    expect((await server.inject('/auth/ways')).json()).toEqual({ provider: true, password: true })
    expect((await server.inject('/collections')).headers.location).toBe(
      '/sign-in?returnTo=%2Fcollections',
    )
    const answer = await signIn('NINA', right)
    expect(answer.statusCode).toBe(204)
    expect((await me(session(answer))).json()).toMatchObject({
      name: 'Nina Example',
      isAdmin: false,
    })
    const root = await signIn('root', 'another long password')
    expect(field((await me(session(root))).json(), 'isAdmin')).toBe(true)
    const audited = await db.selectFrom('audit').select('action').execute()
    expect(audited.map((row) => row.action)).toEqual(['member.sign-in', 'member.sign-in'])
  })

  test('AC-A-01-2 with local accounts only, there is no provider to sign in with', async () => {
    const { server, signIn } = await setUp({
      HOMELAB_OIDC_ISSUER: '',
      HOMELAB_OIDC_CLIENT_ID: '',
      HOMELAB_OIDC_CLIENT_SECRET: '',
    })
    expect((await server.inject('/auth/login')).statusCode).toBe(404)
    expect((await server.inject('/auth/ways')).json()).toEqual({ provider: false, password: true })
    expect((await server.inject('/collections')).headers.location).toBe(
      '/sign-in?returnTo=%2Fcollections',
    )
    // The sign-in and first-start pages open without a session, whatever their query.
    for (const page of ['/sign-in?returnTo=%2Fcollections', '/setup', '/signed-out'])
      expect((await server.inject(page)).headers.location).toBeUndefined()
    expect((await signIn('nina', right)).statusCode).toBe(204)
    const ready = await server.inject('/health/ready')
    expect(field(field(ready.json(), 'checks'), 'identityProvider')).toBeUndefined()
  })

  test('AC-A-22-1 a password of 12 to 128 characters; a member changes their own by giving the current one; none ever kept in clear', async () => {
    const { server, signIn, me, db, logs } = await setUp()
    const token = session(await signIn('nina', right))
    const change = async (current: string, password: string) =>
      server.inject({
        method: 'PUT',
        url: '/api/me/password',
        cookies: { homelab_session: token },
        body: { current, password },
      })
    // A local account's member is offered the change (FR-A-22).
    expect(field((await me(token)).json(), 'hasPassword')).toBe(true)
    expect((await change(right, 'x'.repeat(11))).statusCode).toBe(400)
    expect((await change(right, 'x'.repeat(129))).statusCode).toBe(400)
    expect((await change('not the password', 'twelve chars')).statusCode).toBe(403)
    expect((await change(right, 'twelve chars')).statusCode).toBe(204)
    expect((await signIn('nina', right)).statusCode).toBe(401)
    expect((await signIn('nina', 'twelve chars')).statusCode).toBe(204)
    const stored = await db.selectFrom('local_accounts').select('password_hash').execute()
    for (const row of stored)
      expect(row.password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/)
    const kept = JSON.stringify([logs, await db.selectFrom('audit').selectAll().execute()])
    for (const password of [right, 'twelve chars', 'not the password']) {
      expect(kept).not.toContain(password)
    }
  })

  test('AC-A-24-1 after 10 wrong passwords the right one is refused for 15 minutes; an unknown username answers as a wrong password', async () => {
    const { signIn, later } = await setUp({ HOMELAB_SIGN_IN_LIMIT: '100' })
    const unknown = await signIn('nobody', right)
    const wrong = await signIn('nina', 'not the password')
    expect([unknown.statusCode, field(unknown.json(), 'code')]).toEqual([
      wrong.statusCode,
      field(wrong.json(), 'code'),
    ])
    for (let n = 1; n < 10; n++) await signIn('nina', 'not the password')
    expect((await signIn('nina', right)).statusCode).toBe(401)
    later(14)
    expect((await signIn('nina', right)).statusCode).toBe(401)
    later(2)
    expect((await signIn('nina', right)).statusCode).toBe(204)
  })

  test('NFR-015 a password is changed only by its own signed-in member, and only for a local account', async () => {
    const { server, signIn } = await setUp()
    const body = { current: right, password: 'twelve chars' }
    const put = async (token: string) =>
      server.inject({
        method: 'PUT',
        url: '/api/me/password',
        cookies: { homelab_session: token },
        body,
      })
    expect((await put('')).statusCode).toBe(401)
    const idp = await identityProvider()
    const other = await start(idp.issuer, { HOMELAB_LOCAL_ACCOUNTS: 'true' })
    idp.accounts.set('sub-oidc', { name: 'Oidc Member', email: 'oidc@example.test', groups: [] })
    const oidcSession = (await oidcSignIn(other.server, idp, 'sub-oidc')).session?.value ?? ''
    expect(
      (
        await other.server.inject({
          method: 'PUT',
          url: '/api/me/password',
          cookies: { homelab_session: oidcSession },
          body,
        })
      ).statusCode,
    ).toBe(404)
    expect((await put(session(await signIn('nina', right)))).statusCode).toBe(204)
  })
})
