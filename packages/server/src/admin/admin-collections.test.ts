import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team as setUp } from '../test/team.ts'

const listOf = (answer: unknown, key: string): unknown[] => {
  const list = field(answer, key)
  return Array.isArray(list) ? list.map((each: unknown) => each) : []
}

// The shared collections for administrators (FR-G-12): listed with storage, collection administrators and documents;
// renamed and their roles changed through the routes their page already uses.
describe('the shared collections', () => {
  test('AC-G-12-1 an administrator lists the shared collections, never a personal one, with storage, collection administrators and documents', async () => {
    const { as, call, memberId } = await setUp()
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' })
    const engineering = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', {
        name: 'Engineering',
        kind: 'shared',
        roles: [
          { right: 'admin', subject: { kind: 'group', name: 'editors' } },
          { right: 'read', subject: { kind: 'everyone' } },
        ],
      }),
    )
    const answer: unknown = (await call(as('sub-admin'), 'GET', '/api/admin/collections')).json()
    // Team's identifier and its administrator's are the fixture's own: left out.
    const shown = listOf(answer, 'collections').map((each) => ({
      name: field(each, 'name'),
      storage: field(each, 'storage'),
      admins: field(each, 'admins'),
      documents: field(each, 'documents'),
    }))
    expect(field(listOf(answer, 'collections')[0], 'id')).toBe(engineering)
    expect(shown).toEqual([
      {
        name: 'Engineering',
        storage: 'database',
        admins: [{ kind: 'group', name: 'editors' }],
        documents: 0,
      },
      {
        name: 'Team',
        storage: 'database',
        admins: [
          { kind: 'member', id: await memberId('sub-coll-admin'), name: 'Collection admin' },
        ],
        documents: 2,
      },
    ])
  })

  test('AC-G-12-1 an administrator changes a collection’s name and roles, and members see it; anyone else is refused', async () => {
    const { as, call, team } = await setUp()
    const names = async (account: string) =>
      listOf((await call(as(account), 'GET', '/api/collections')).json(), 'collections').map(
        (each) => field(each, 'name'),
      )
    expect(await names('sub-outsider')).not.toContain('Team')
    for (const account of ['sub-reader', 'sub-writer', 'sub-outsider'])
      expect(
        (await call(as(account), 'PUT', `/api/collections/${team}/name`, { name: 'Handbook' }))
          .statusCode,
      ).not.toBe(204)
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/collections/${team}/name`, { name: 'Handbook' }))
        .statusCode,
    ).toBe(204)
    const roles = [
      { right: 'read', subject: { kind: 'group', name: 'staff' } },
      { right: 'read', subject: { kind: 'group', name: 'guests' } },
      { right: 'admin', subject: { kind: 'group', name: 'editors' } },
    ]
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/collections/${team}/roles`, { roles })).statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/collections/${team}/roles`, { roles })).statusCode,
    ).toBe(204)
    expect(await names('sub-reader')).toContain('Handbook')
    expect(await names('sub-outsider')).toContain('Handbook')
    const listed = listOf(
      (await call(as('sub-admin'), 'GET', '/api/admin/collections')).json(),
      'collections',
    )
    expect(listed.map((each) => [field(each, 'name'), field(each, 'admins')])).toEqual([
      ['Handbook', [{ kind: 'group', name: 'editors' }]],
    ])
  })

  test('the list answers each role as the rule says (NFR-015)', async () => {
    const { as, call } = await setUp()
    const roles = ['', 'sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-outsider', 'sub-admin']
    const got = []
    for (const role of roles)
      got.push(
        (await call(role === '' ? '' : as(role), 'GET', '/api/admin/collections')).statusCode,
      )
    expect(got).toEqual([401, 403, 403, 403, 403, 200])
  })
})
