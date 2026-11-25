import { HocuspocusProvider } from '@hocuspocus/provider'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { closedAtEnd, collab, eventually } from '../test/collab.ts'
import { idOf } from '../test/team.ts'

const temporary = 'a temporary password'

const listOf = (answer: unknown, key: string): unknown[] => {
  const list = field(answer, key)
  return Array.isArray(list) ? list.map((each: unknown) => each) : []
}

// A team with local accounts switched on beside the provider; documents stored every 100 ms.
const setUp = async () => {
  const context = await collab({
    HOMELAB_LOCAL_ACCOUNTS: 'true',
    HOMELAB_COLLAB_DEBOUNCE_MS: '100',
  })
  const { as, call, server } = context
  const accounts = '/api/admin/accounts'
  const make = async (by: string, body: object) => call(as(by), 'POST', accounts, body)
  const signIn = async (username: string, password: string) => {
    const answer = await server.inject({
      method: 'POST',
      url: '/auth/password',
      body: { username, password },
    })
    return {
      status: answer.statusCode,
      session: answer.cookies.find((cookie) => cookie.name === 'homelab_session')?.value ?? '',
    }
  }
  const nina = idOf(
    await make('sub-admin', {
      username: 'nina',
      name: 'Nina Example',
      groups: ['editors'],
      password: temporary,
    }),
  )
  // Her own password set at once, as the first sign-in asks (FR-A-22).
  const first = await signIn('nina', temporary)
  await call(first.session, 'PUT', '/api/me/password', {
    current: temporary,
    password: 'her own long password',
  })
  return { ...context, accounts, make, signIn, nina }
}

// Local accounts administered (FR-A-21, FR-A-22, FR-A-24).
describe('local accounts administered', () => {
  test('AC-A-21-1 an administrator makes an account with a group members signed in with; its member reaches what the group gives; no one else makes one', async () => {
    const { as, call, make, signIn, open, db, accounts, nina } = await setUp()
    const offered = await call(as('sub-admin'), 'GET', '/api/directory?q=edit')
    expect(field(offered.json(), 'groups')).toEqual(['editors'])
    const { session } = await signIn('NINA', 'her own long password')
    expect(
      (await call(session, 'PUT', `/api/documents/${open}/title`, { title: 'By Nina' })).statusCode,
    ).toBe(204)
    const body = { username: 'other', name: 'Other', groups: [], password: temporary }
    expect((await make('sub-writer', body)).statusCode).toBe(403)
    expect((await call('', 'POST', accounts, body)).statusCode).toBe(401)
    expect((await make('sub-admin', { ...body, username: 'Nina' })).statusCode).toBe(409)
    expect((await make('sub-admin', { ...body, username: 'no spaces' })).statusCode).toBe(400)
    expect((await make('sub-admin', { ...body, password: 'too short' })).statusCode).toBe(400)
    // Its name and groups changed; the groups at its next sign-in (FR-A-03).
    expect(
      (
        await call(as('sub-admin'), 'PUT', `${accounts}/${nina}`, {
          name: 'Nina Renamed',
          groups: ['staff'],
        })
      ).statusCode,
    ).toBe(204)
    const again = await signIn('nina', 'her own long password')
    expect(field((await call(again.session, 'GET', '/api/me')).json(), 'name')).toBe('Nina Renamed')
    expect(
      (await call(again.session, 'PUT', `/api/documents/${open}/title`, { title: 'Again' }))
        .statusCode,
    ).toBe(403)
    const listed = await call(as('sub-admin'), 'GET', '/api/admin/members')
    const row = listOf(listed.json(), 'members').find((each) => field(each, 'id') === nina)
    expect(field(row, 'account')).toEqual({ username: 'nina', disabled: false, paused: false })
    const audited = await db
      .selectFrom('audit')
      .select('action')
      .where('action', 'like', 'account.%')
      .execute()
    expect(audited.map((each) => each.action)).toEqual([
      'account.create',
      'account.password',
      'account.update',
    ])
  })

  test('AC-A-21-2 a disabled account loses its session and its open document at once, signs in no more until enabled', async () => {
    const { as, call, signIn, open, url, accounts, nina, db, logs } = await setUp()
    const { session } = await signIn('nina', 'her own long password')
    const ticket = await call(session, 'POST', `/api/documents/${open}/collab`)
    const provider = new HocuspocusProvider({
      url,
      name: open,
      document: new Y.Doc(),
      token: String(field(ticket.json(), 'token')),
    })
    closedAtEnd(provider)
    await eventually(() => provider.isSynced)
    const disable = async (disabled: boolean) =>
      call(as('sub-admin'), 'PUT', `${accounts}/${nina}/disabled`, { disabled })
    expect((await disable(true)).statusCode).toBe(204)
    expect((await call(session, 'GET', '/api/me')).statusCode).toBe(401)
    await eventually(() => !provider.isAuthenticated, 3000)
    expect((await signIn('nina', 'her own long password')).status).toBe(401)
    expect((await disable(false)).statusCode).toBe(204)
    expect((await signIn('nina', 'her own long password')).status).toBe(204)
    const kept = JSON.stringify([logs, await db.selectFrom('audit').selectAll().execute()])
    expect(kept).not.toContain('her own long password')
    expect(kept).not.toContain(temporary)
  })

  test('AC-A-22-2 a temporary password ends the sessions; the member changes it before anything else; neither password is ever kept in clear', async () => {
    const { as, call, signIn, accounts, nina, db, logs } = await setUp()
    const { session } = await signIn('nina', 'her own long password')
    expect(
      (
        await call(as('sub-admin'), 'POST', `${accounts}/${nina}/password`, {
          password: 'a new temporary one',
        })
      ).statusCode,
    ).toBe(204)
    expect((await call(session, 'GET', '/api/me')).statusCode).toBe(401)
    const reset = await signIn('nina', 'a new temporary one')
    expect(field((await call(reset.session, 'GET', '/api/me')).json(), 'mustChangePassword')).toBe(
      true,
    )
    const refused = await call(reset.session, 'GET', '/api/collections')
    expect([refused.statusCode, field(refused.json(), 'code')]).toEqual([
      403,
      'password-change-required',
    ])
    expect(
      (
        await call(reset.session, 'PUT', '/api/me/password', {
          current: 'a new temporary one',
          password: 'chosen by nina again',
        })
      ).statusCode,
    ).toBe(204)
    expect((await call(reset.session, 'GET', '/api/collections')).statusCode).toBe(200)
    const kept = JSON.stringify([logs, await db.selectFrom('audit').selectAll().execute()])
    for (const password of ['a new temporary one', 'chosen by nina again'])
      expect(kept).not.toContain(password)
  })

  test('AC-A-24-1 the administrators are told when an account is paused', async () => {
    const { as, call, signIn } = await setUp()
    for (let n = 0; n < 10; n++) await signIn('nina', 'not her password')
    const told = await call(as('sub-admin'), 'GET', '/api/notifications')
    const notifications = listOf(told.json(), 'notifications')
    expect(
      notifications.map((each) => [field(each, 'kind'), field(field(each, 'about'), 'title')]),
    ).toContainEqual(['account-paused', 'Nina Example'])
  })

  test('AC-A-21-3 an administrator cannot disable their own account', async () => {
    const { call, make, signIn, as, accounts } = await setUp()
    const root = idOf(
      await make('sub-admin', {
        username: 'root',
        name: 'Root Example',
        groups: ['kb-admins'],
        password: temporary,
      }),
    )
    const first = await signIn('root', temporary)
    await call(first.session, 'PUT', '/api/me/password', {
      current: temporary,
      password: 'the root long password',
    })
    const { session } = await signIn('root', 'the root long password')
    const own = await call(session, 'PUT', `${accounts}/${root}/disabled`, { disabled: true })
    expect([own.statusCode, field(own.json(), 'code')]).toEqual([409, 'own-account'])
    expect((await call(session, 'GET', '/api/me')).statusCode).toBe(200)
    // Another administrator may.
    expect(
      (await call(as('sub-admin'), 'PUT', `${accounts}/${root}/disabled`, { disabled: true }))
        .statusCode,
    ).toBe(204)
  })

  test('NFR-015 accounts are administered by administrators only', async () => {
    const { as, call, accounts, nina } = await setUp()
    const routes: readonly (readonly ['POST' | 'PUT', string, object])[] = [
      ['POST', accounts, { username: 'x', name: 'X', groups: [], password: temporary }],
      ['PUT', `${accounts}/${nina}`, { name: 'X', groups: [] }],
      ['PUT', `${accounts}/${nina}/disabled`, { disabled: false }],
      ['POST', `${accounts}/${nina}/password`, { password: temporary }],
    ]
    for (const [method, url, body] of routes) {
      expect([
        (await call('', method, url, body)).statusCode,
        (await call(as('sub-writer'), method, url, body)).statusCode,
        (await call(as('sub-coll-admin'), method, url, body)).statusCode,
      ]).toEqual([401, 403, 403])
    }
    expect(
      (await call(as('sub-admin'), 'PUT', `${accounts}/nobody/disabled`, { disabled: true }))
        .statusCode,
    ).toBe(404)
  })
})
