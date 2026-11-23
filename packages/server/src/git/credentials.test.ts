import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// Synthetic secrets: no real token or key.
const token = 'tok-3f9a1c7e5b2d4f60a8e1'
const key =
  '-----BEGIN OPENSSH PRIVATE KEY-----\nc3ludGhldGljLWtleS1mb3ItdGVzdHM=\n-----END OPENSSH PRIVATE KEY-----\n'

const names = (answer: unknown): string[] => {
  const list = field(answer, 'credentials')
  return Array.isArray(list) ? list.map((each: unknown) => String(field(each, 'name'))) : []
}

// A member's own git credentials (FR-G-18), encrypted and never returned (FR-G-04).
describe('git credentials', () => {
  test('AC-G-18-1 a key not shared is offered to its owner only; shared with a group, its members may choose it; no one sees its value', async () => {
    const { as, call } = await team()
    // The writer (groups staff and editors) adds a key; the reader (group staff) does not see it.
    const added = await call(as('sub-writer'), 'POST', '/api/credentials', {
      name: 'Deploy key',
      kind: 'ssh',
      key,
    })
    expect(added.statusCode).toBe(201)
    const id = idOf(added)
    expect(names((await call(as('sub-writer'), 'GET', '/api/credentials')).json())).toEqual([
      'Deploy key',
    ])
    expect(names((await call(as('sub-reader'), 'GET', '/api/credentials')).json())).toEqual([])

    expect(
      (
        await call(as('sub-writer'), 'PUT', `/api/credentials/${id}/sharing`, {
          members: [],
          groups: ['staff'],
        })
      ).statusCode,
    ).toBe(204)
    const offered = await call(as('sub-reader'), 'GET', '/api/credentials')
    expect(names(offered.json())).toEqual(['Deploy key'])
    expect(JSON.stringify(offered.json())).not.toContain('OPENSSH')
    expect(
      JSON.stringify((await call(as('sub-writer'), 'GET', '/api/credentials')).json()),
    ).not.toContain('OPENSSH')
    // Only its owner renames, shares or deletes it.
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/credentials/${id}`, { name: 'Mine now' }))
        .statusCode,
    ).toBe(403)
    expect((await call(as('sub-reader'), 'DELETE', `/api/credentials/${id}`)).statusCode).toBe(403)
    expect((await call(as('sub-admin'), 'DELETE', `/api/credentials/${id}`)).statusCode).toBe(404)

    // Stopping sharing takes it away again.
    await call(as('sub-writer'), 'PUT', `/api/credentials/${id}/sharing`, {
      members: [],
      groups: [],
    })
    expect(names((await call(as('sub-reader'), 'GET', '/api/credentials')).json())).toEqual([])
  })

  test('AC-G-04-1 a token is never returned, not even to an administrator, and is not stored in clear', async () => {
    const { as, call, db, logs } = await team()
    const added = await call(as('sub-admin'), 'POST', '/api/credentials', {
      name: 'Host token',
      kind: 'token',
      user: 'robot',
      token,
    })
    expect(added.statusCode).toBe(201)
    expect(JSON.stringify(added.json())).not.toContain(token)
    const listed = await call(as('sub-admin'), 'GET', '/api/credentials')
    expect(JSON.stringify(listed.json())).not.toContain(token)
    expect(field(field(listed.json(), 'credentials'), '0')).toMatchObject({
      name: 'Host token',
      kind: 'token',
      user: 'robot',
      mine: true,
    })
    const rows = await db.selectFrom('git_credentials').selectAll().execute()
    expect(JSON.stringify(rows)).not.toContain(token)
    const audit = await db.selectFrom('audit').selectAll().execute()
    expect(JSON.stringify(audit)).not.toContain(token)
    expect(logs.join('\n')).not.toContain(token)
  })

  test('renamed, shared with a member, deleted by its owner; each change audited', async () => {
    const { as, call, db, memberId } = await team()
    const id = idOf(
      await call(as('sub-writer'), 'POST', '/api/credentials', {
        name: 'Token',
        kind: 'token',
        token,
      }),
    )
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/credentials/${id}`, { name: 'CI token' }))
        .statusCode,
    ).toBe(204)
    await call(as('sub-writer'), 'PUT', `/api/credentials/${id}/sharing`, {
      members: [await memberId('sub-coll-admin')],
      groups: [],
    })
    expect(names((await call(as('sub-coll-admin'), 'GET', '/api/credentials')).json())).toEqual([
      'CI token',
    ])
    // Its owner sees whom it is shared with, by name; whom it is shared with does not.
    expect(
      field(
        field((await call(as('sub-writer'), 'GET', '/api/credentials')).json(), 'credentials'),
        '0',
      ),
    ).toMatchObject({
      sharing: { members: [{ name: 'Collection admin' }], groups: [] },
      usedBy: [],
    })
    expect(
      field(
        field((await call(as('sub-coll-admin'), 'GET', '/api/credentials')).json(), 'credentials'),
        '0',
      ),
    ).toMatchObject({ sharing: null, usedBy: null, mine: false })
    expect((await call(as('sub-writer'), 'DELETE', `/api/credentials/${id}`)).statusCode).toBe(204)
    expect(names((await call(as('sub-coll-admin'), 'GET', '/api/credentials')).json())).toEqual([])
    const actions = await db
      .selectFrom('audit')
      .select('action')
      .where('target_kind', '=', 'credential')
      .execute()
    expect(actions.map((row) => row.action)).toEqual([
      'credential.create',
      'credential.rename',
      'credential.share',
      'credential.delete',
    ])
  })

  test('a key or token that is not one, or a name too long, is refused', async () => {
    const { as, call } = await team()
    const add = async (body: object) =>
      (await call(as('sub-writer'), 'POST', '/api/credentials', body)).statusCode
    expect(await add({ name: 'K', kind: 'ssh', key: 'not a key' })).toBe(400)
    expect(await add({ name: 'T', kind: 'token', token: '' })).toBe(400)
    expect(await add({ name: 'T', kind: 'token', token: 'a\nb' })).toBe(400)
    expect(await add({ name: 'x'.repeat(201), kind: 'token', token })).toBe(400)
    // A refusal never repeats the value it refused.
    const refused = await call(as('sub-writer'), 'POST', '/api/credentials', {
      name: 'T',
      kind: 'token',
      token: `${token}\n`,
    })
    expect(refused.statusCode).toBe(400)
    expect(refused.body).not.toContain(token)
  })
})
