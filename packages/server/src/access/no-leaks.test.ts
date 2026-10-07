import { randomUUID } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import { field, start } from '../test/app.ts'
import { identityProvider, signIn } from '../test/identity-provider.ts'

const idOf = (response: { readonly json: () => unknown }): string =>
  String(field(response.json(), 'id'))

// A shared collection where staff read, editors edit, and one member administers it; "Secret" lets only
// editors read it (FR-A-07 to FR-A-09).
const setUp = async () => {
  const idp = await identityProvider()
  idp.accounts.set('sub-reader', { name: 'Reader', groups: ['staff'] })
  idp.accounts.set('sub-writer', { name: 'Writer', groups: ['staff', 'editors'] })
  idp.accounts.set('sub-coll-admin', { name: 'Collection admin', groups: [] })
  idp.accounts.set('sub-admin', { name: 'Admin', groups: ['kb-admins'] })
  idp.accounts.set('sub-outsider', { name: 'Outsider', groups: ['guests'] })
  const { server, db } = await start(idp.issuer)
  const sessions = new Map<string, string>()
  for (const account of [
    'sub-reader',
    'sub-writer',
    'sub-coll-admin',
    'sub-admin',
    'sub-outsider',
  ]) {
    sessions.set(account, (await signIn(server, idp, account)).session?.value ?? '')
  }
  const as = (account: string) => sessions.get(account) ?? ''
  const call = async (session: string, method: 'GET' | 'POST', url: string, body?: object) =>
    server.inject({ method, url, cookies: { homelab_session: session }, ...(body ? { body } : {}) })
  const team = idOf(
    await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Team', kind: 'shared' }),
  )
  const open = idOf(
    await call(as('sub-admin'), 'POST', `/api/collections/${team}/documents`, { title: 'Open' }),
  )
  const secret = idOf(
    await call(as('sub-admin'), 'POST', `/api/collections/${team}/documents`, { title: 'Secret' }),
  )
  const memberId = async (subject: string) =>
    (
      await db
        .selectFrom('members')
        .select('id')
        .where('subject', '=', subject)
        .executeTakeFirstOrThrow()
    ).id
  const grant = async (
    document: string | null,
    right: string,
    kind: string,
    subject: string | null,
  ) =>
    db
      .insertInto('permissions')
      .values({
        id: randomUUID(),
        collection_id: team,
        document_id: document,
        right,
        subject_kind: kind,
        subject,
      })
      .execute()
  await grant(null, 'read', 'group', 'staff')
  await grant(null, 'edit', 'group', 'editors')
  await grant(null, 'admin', 'member', await memberId('sub-coll-admin'))
  await grant(secret, 'read', 'group', 'editors')
  return { as, call, team, open, secret }
}

describe('nothing a member may not read reaches them (FR-A-11)', () => {
  test('AC-A-11-1 browsing: a document a member may not read is not in its collection’s list', async () => {
    const { as, call, team } = await setUp()
    const titles = async (account: string) => {
      const list = field(
        (await call(as(account), 'GET', `/api/collections/${team}/documents`)).json(),
        'documents',
      )
      return Array.isArray(list) ? list.map((item: unknown) => field(item, 'title')) : []
    }
    expect(await titles('sub-reader')).toEqual(['Open'])
    expect(await titles('sub-writer')).toEqual(['Open', 'Secret'])
    expect(await titles('sub-coll-admin')).toEqual(['Open', 'Secret'])
    expect(await titles('sub-admin')).toEqual(['Open', 'Secret'])
  })

  test('AC-A-11-1 browsing: a collection a member has no role in is not in their list', async () => {
    const { as, call } = await setUp()
    const names = async (account: string) =>
      JSON.stringify((await call(as(account), 'GET', '/api/collections')).json())
    expect(await names('sub-reader')).toContain('Team')
    expect(await names('sub-outsider')).not.toContain('Team')
  })

  test('AC-A-11-2 the API: a document a member may not read answers as if it did not exist', async () => {
    const { as, call, secret } = await setUp()
    const reader = await call(as('sub-reader'), 'GET', `/api/documents/${secret}`)
    expect(reader.statusCode).toBe(404)
    expect(JSON.stringify(reader.json())).not.toContain('Secret')
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${secret}`)).statusCode).toBe(200)
  })
})

describe('authorisation for every route and role (NFR-015)', () => {
  test('reader, writer, collection administrator, administrator and a member with no role, on each route', async () => {
    const { as, call, team, open, secret } = await setUp()
    const roles = [
      'sub-reader',
      'sub-writer',
      'sub-coll-admin',
      'sub-admin',
      'sub-outsider',
    ] as const
    const expected: readonly (readonly [
      string,
      string,
      string,
      object | undefined,
      readonly number[],
    ])[] = [
      [
        'list documents',
        'GET',
        `/api/collections/${team}/documents`,
        undefined,
        [200, 200, 200, 200, 404],
      ],
      ['read a document', 'GET', `/api/documents/${open}`, undefined, [200, 200, 200, 200, 404]],
      [
        'read a narrowed document',
        'GET',
        `/api/documents/${secret}`,
        undefined,
        [404, 200, 200, 200, 404],
      ],
      [
        'create at the top level',
        'POST',
        `/api/collections/${team}/documents`,
        { title: 'New' },
        [403, 201, 201, 201, 404],
      ],
    ]
    for (const [what, method, url, body, statuses] of expected) {
      const got = []
      for (const role of roles)
        got.push((await call(as(role), method === 'GET' ? 'GET' : 'POST', url, body)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })
})
