import { tokenList } from '@homelab/contract/tokens'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

// Personal tokens for agents (FR-G-10, FR-G-09, decision-7): made, listed and revoked by their member, a bearer
// token beside the session on the routes open to agents.
const setUp = async (now: () => Date = () => new Date()) => {
  const context = await team({}, now)
  const { as, call, server } = context
  const make = async (account: string, body: object) =>
    call(as(account), 'POST', '/api/tokens', body)
  const bearer = async (
    token: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    body?: object,
  ) =>
    server.inject({
      method,
      url,
      headers: { authorization: `Bearer ${token}` },
      ...(body ? { body } : {}),
    })
  return { ...context, make, bearer }
}

const listOf = (response: { readonly json: () => unknown }) =>
  tokenList.parse(response.json()).tokens

const tokenOf = (response: { readonly json: () => unknown }): string =>
  String(field(response.json(), 'token'))

describe('personal tokens', () => {
  test('AC-G-10-1 a third token is shown once and never again; revoking one stops only that one; the list shows last use', async () => {
    const { as, call, make, bearer } = await setUp()
    const first = tokenOf(await make('sub-writer', { name: 'Laptop agent' }))
    const second = tokenOf(await make('sub-writer', { name: 'Build agent' }))
    const third = await make('sub-writer', { name: 'Review agent', access: 'write' })
    expect(third.statusCode).toBe(201)
    expect(third.json()).toMatchObject({ name: 'Review agent', access: 'write', lastUsedAt: null })
    expect(tokenOf(third)).toMatch(/^hl_[\w-]{43}$/)
    // Never again: the list holds no token, and the database only its hash.
    const listed = await call(as('sub-writer'), 'GET', '/api/tokens')
    expect(listed.statusCode).toBe(200)
    expect(listed.body).not.toContain(tokenOf(third))
    expect(listOf(listed).map((each) => each.name)).toEqual([
      'Laptop agent',
      'Build agent',
      'Review agent',
    ])

    expect((await bearer(first, 'GET', '/api/collections')).statusCode).toBe(200)
    const used = listOf(await call(as('sub-writer'), 'GET', '/api/tokens'))
    expect(used.find((each) => each.name === 'Laptop agent')?.lastUsedAt).toMatch(/^\d{4}-/)
    expect(used.find((each) => each.name === 'Build agent')?.lastUsedAt).toBeNull()

    const revoked = used.find((each) => each.name === 'Laptop agent')?.id ?? ''
    expect((await call(as('sub-writer'), 'DELETE', `/api/tokens/${revoked}`)).statusCode).toBe(204)
    expect((await bearer(first, 'GET', '/api/collections')).statusCode).toBe(401)
    expect((await bearer(second, 'GET', '/api/collections')).statusCode).toBe(200)
    expect((await bearer(tokenOf(third), 'GET', '/api/collections')).statusCode).toBe(200)
    expect(
      listOf(await call(as('sub-writer'), 'GET', '/api/tokens')).map((each) => each.name),
    ).toEqual(['Build agent', 'Review agent'])
  })

  test('AC-G-10-2 a read-only token is refused a change, saying it only reads', async () => {
    const { make, bearer, team: collection } = await setUp()
    const reads = tokenOf(await make('sub-writer', { name: 'Reader agent', access: 'read' }))
    const refused = await bearer(reads, 'POST', `/api/collections/${collection}/documents`, {
      title: 'By an agent',
    })
    expect(refused.statusCode).toBe(403)
    expect(refused.json()).toMatchObject({ code: 'token-reads-only' })
    const writes = tokenOf(await make('sub-writer', { name: 'Writer agent', access: 'write' }))
    expect(
      (
        await bearer(writes, 'POST', `/api/collections/${collection}/documents`, {
          title: 'By an agent',
        })
      ).statusCode,
    ).toBe(201)
  })

  test('AC-G-10-3 a token made without choosing only reads; one past its date is refused, saying it expired', async () => {
    let at = new Date('2026-11-26T10:00:00Z')
    const { make, bearer } = await setUp(() => at)
    const plain = await make('sub-writer', { name: 'Plain agent' })
    expect(plain.json()).toMatchObject({ access: 'read', expiresAt: null })
    const dated = tokenOf(
      await make('sub-writer', { name: 'Dated agent', expiresAt: '2026-11-27T10:00:00.000Z' }),
    )
    expect((await bearer(dated, 'GET', '/api/collections')).statusCode).toBe(200)
    // A date already past is no token to make.
    expect(
      (await make('sub-writer', { name: 'Late agent', expiresAt: '2026-11-26T09:00:00.000Z' }))
        .statusCode,
    ).toBe(400)
    at = new Date('2026-11-27T10:00:01Z')
    const expired = await bearer(dated, 'GET', '/api/collections')
    expect(expired.statusCode).toBe(401)
    expect(expired.json()).toMatchObject({ code: 'token-expired' })
  })

  test('AC-G-09-1 the audit shows the agent and the member it acts for', async () => {
    const { as, call, db, make, bearer, memberId, team: collection } = await setUp()
    const writes = tokenOf(await make('sub-writer', { name: 'Writer agent', access: 'write' }))
    const created = await bearer(writes, 'POST', `/api/collections/${collection}/documents`, {
      title: 'By an agent',
    })
    const id = String(field(created.json(), 'id'))
    const entry = await db
      .selectFrom('audit')
      .select(['actor_member', 'actor_agent'])
      .where('action', '=', 'document.create')
      .where('target_id', '=', id)
      .executeTakeFirstOrThrow()
    expect(entry).toEqual({
      actor_member: await memberId('sub-writer'),
      actor_agent: 'Writer agent',
    })
    const read = await call(as('sub-admin'), 'GET', `/api/audit?agent=Writer%20agent`)
    expect(read.json()).toMatchObject({
      entries: [{ actor: { name: 'Writer' }, agent: 'Writer agent', action: 'document.create' }],
    })
  })

  test('a token works within its member’s permissions and only where agents are let in', async () => {
    const { make, bearer, team: collection } = await setUp()
    const reader = tokenOf(await make('sub-reader', { name: 'Agent', access: 'write' }))
    // The reader may not create documents here; neither may their agent.
    expect(
      (await bearer(reader, 'POST', `/api/collections/${collection}/documents`, { title: 'No' }))
        .statusCode,
    ).toBe(403)
    // A route not open to agents, a token's own management among them.
    const notOpen = await bearer(reader, 'GET', '/api/tokens')
    expect(notOpen.statusCode).toBe(403)
    expect(notOpen.json()).toMatchObject({ code: 'not-for-agents' })
    expect((await bearer(reader, 'POST', '/api/tokens', { name: 'More' })).statusCode).toBe(403)
    expect((await bearer('hl_unknown', 'GET', '/api/collections')).statusCode).toBe(401)
  })

  test('each member sees and revokes only their own tokens; no session, no tokens (NFR-015)', async () => {
    const { as, call, make } = await setUp()
    await make('sub-writer', { name: 'Writer agent' })
    const id = listOf(await call(as('sub-writer'), 'GET', '/api/tokens'))[0]?.id ?? ''
    for (const account of ['sub-reader', 'sub-coll-admin', 'sub-admin', 'sub-outsider']) {
      expect((await call(as(account), 'GET', '/api/tokens')).json()).toEqual({ tokens: [] })
      expect((await call(as(account), 'DELETE', `/api/tokens/${id}`)).statusCode).toBe(404)
    }
    expect((await call('', 'GET', '/api/tokens')).statusCode).toBe(401)
    expect((await call('', 'POST', '/api/tokens', { name: 'x' })).statusCode).toBe(401)
    expect((await call('', 'DELETE', `/api/tokens/${id}`)).statusCode).toBe(401)
    // Two tokens of one member never share a name, which names the agent in the audit.
    expect((await make('sub-writer', { name: 'Writer agent' })).statusCode).toBe(409)
  })
})
