import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team as setUp } from '../test/team.ts'

const staffRead = { right: 'read', subject: { kind: 'group', name: 'staff' } }
const editorsEdit = { right: 'edit', subject: { kind: 'group', name: 'editors' } }

describe('roles in a shared collection (FR-A-07)', () => {
  test('AC-A-07-2 a writer cannot assign a role or rename; a collection administrator can, and it is audited', async () => {
    const { as, call, db, team, memberId } = await setUp()
    const roles = [staffRead, editorsEdit]
    const writer = as('sub-writer')
    expect(
      (await call(writer, 'PUT', `/api/collections/${team}/roles`, { roles })).statusCode,
    ).toBe(403)
    expect(
      (await call(writer, 'PUT', `/api/collections/${team}/name`, { name: 'Renamed' })).statusCode,
    ).toBe(403)
    const collAdmin = as('sub-coll-admin')
    const self = await memberId('sub-coll-admin')
    const mine = { right: 'admin', subject: { kind: 'member', id: self } }
    const changed = await call(collAdmin, 'PUT', `/api/collections/${team}/roles`, {
      roles: [...roles, mine],
    })
    expect(changed.statusCode).toBe(204)
    const listed = field(
      (await call(collAdmin, 'GET', `/api/collections/${team}/roles`)).json(),
      'roles',
    )
    expect(listed).toEqual(
      expect.arrayContaining([
        staffRead,
        editorsEdit,
        { right: 'admin', subject: { kind: 'member', id: self, name: 'Collection admin' } },
      ]),
    )
    expect(listed).toHaveLength(3)
    expect(
      (await call(collAdmin, 'PUT', `/api/collections/${team}/name`, { name: 'Renamed' }))
        .statusCode,
    ).toBe(204)
    expect(JSON.stringify((await call(writer, 'GET', '/api/collections')).json())).toContain(
      'Renamed',
    )
    const audit = await db
      .selectFrom('audit')
      .select(['action', 'actor_member', 'target_id'])
      .where('action', 'in', ['collection.roles', 'collection.rename'])
      .execute()
    expect(audit).toEqual([
      { action: 'collection.roles', actor_member: self, target_id: team },
      { action: 'collection.rename', actor_member: self, target_id: team },
    ])
  })

  test('AC-A-07-3 with its only collection administrator removed, a writer still cannot assign a role, a system administrator can', async () => {
    const { as, call, team } = await setUp()
    const roles = [staffRead, editorsEdit]
    const removed = await call(as('sub-coll-admin'), 'PUT', `/api/collections/${team}/roles`, {
      roles,
    })
    expect(removed.statusCode).toBe(204)
    expect(
      (await call(as('sub-coll-admin'), 'GET', `/api/collections/${team}/roles`)).statusCode,
    ).toBe(404)
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/collections/${team}/roles`, { roles })).statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/collections/${team}/roles`, { roles })).statusCode,
    ).toBe(204)
  })

  test('AC-B-01-1 a shared collection created with its roles appears for the members they allow', async () => {
    const { as, call } = await setUp()
    const created = await call(as('sub-admin'), 'POST', '/api/collections', {
      name: 'Handbook',
      kind: 'shared',
      roles: [staffRead],
    })
    expect(created.statusCode).toBe(201)
    const names = async (account: string) =>
      JSON.stringify((await call(as(account), 'GET', '/api/collections')).json())
    expect(await names('sub-reader')).toContain('Handbook')
    expect(await names('sub-outsider')).not.toContain('Handbook')
    const refused = await call(as('sub-writer'), 'POST', '/api/collections', {
      name: 'Mine',
      kind: 'shared',
      roles: [staffRead],
    })
    expect(refused.statusCode).toBe(403)
  })

  test('AC-D-09-1 roles whose audit entry cannot be written stay as they were', async () => {
    const { as, call, db, team } = await setUp()
    const before = await db.selectFrom('permissions').selectAll().orderBy('id').execute()
    await sql`drop table audit`.execute(db)
    const changed = await call(as('sub-coll-admin'), 'PUT', `/api/collections/${team}/roles`, {
      roles: [staffRead],
    })
    expect(changed.statusCode).toBe(500)
    expect(await db.selectFrom('permissions').selectAll().orderBy('id').execute()).toEqual(before)
  })

  test('FR-A-07 roles name existing members only, and a personal collection has none', async () => {
    const { as, call, team } = await setUp()
    const ghost = { right: 'read', subject: { kind: 'member', id: 'no-such-member' } }
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/collections/${team}/roles`, { roles: [ghost] }))
        .statusCode,
    ).toBe(400)
    const notes = idOf(
      await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    expect(
      (
        await call(as('sub-reader'), 'PUT', `/api/collections/${notes}/roles`, {
          roles: [staffRead],
        })
      ).statusCode,
    ).toBe(400)
    expect(
      (
        await call(as('sub-reader'), 'POST', '/api/collections', {
          name: 'More notes',
          kind: 'personal',
          roles: [staffRead],
        })
      ).statusCode,
    ).toBe(400)
  })

  test('FR-A-07 the directory finds members by name or e-mail address and groups by name for the search fields', async () => {
    const { as, call, memberId } = await setUp()
    const found: unknown = (await call(as('sub-reader'), 'GET', '/api/directory?q=edit')).json()
    expect(found).toEqual({ members: [], groups: ['editors'] })
    const writer: unknown = (await call(as('sub-reader'), 'GET', '/api/directory?q=writer@')).json()
    expect(writer).toEqual({
      members: [{ id: await memberId('sub-writer'), name: 'Writer', email: 'writer@example.test' }],
      groups: [],
    })
  })
})

describe('authorisation for the roles routes (NFR-015)', () => {
  test('reader, writer, collection administrator, administrator and a member with no role', async () => {
    const { as, call, team, memberId } = await setUp()
    const keep = [
      staffRead,
      editorsEdit,
      { right: 'admin', subject: { kind: 'member', id: await memberId('sub-coll-admin') } },
    ]
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const expected = [
      ['list roles', 'GET', `/api/collections/${team}/roles`, undefined, [200, 200, 200, 200, 404]],
      [
        'set roles',
        'PUT',
        `/api/collections/${team}/roles`,
        { roles: keep },
        [403, 403, 204, 204, 404],
      ],
      [
        'rename',
        'PUT',
        `/api/collections/${team}/name`,
        { name: 'Team' },
        [403, 403, 204, 204, 404],
      ],
    ] as const
    for (const [what, method, url, body, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url, body)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })
})
