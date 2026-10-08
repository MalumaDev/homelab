import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// What the tree and the screens need to offer only what the member may do (FR-A-13, FR-F-06, FR-F-07).
describe('browsing the tree', () => {
  test('a list says which items have children the member may read, and which they may edit', async () => {
    const { as, call, memberId, team: collection, open } = await team()
    const writer = as('sub-writer')
    await call(writer, 'POST', `/api/documents/${open}/documents`, { title: 'Child' })
    const box = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Box' }),
    )
    const inside = idOf(
      await call(writer, 'POST', `/api/documents/${box}/documents`, { title: 'Inside' }),
    )
    await call(writer, 'PUT', `/api/documents/${inside}/permissions`, {
      read: [{ kind: 'member', id: await memberId('sub-writer') }],
      edit: null,
    })
    const list = async (account: string) =>
      field(
        (await call(as(account), 'GET', `/api/collections/${collection}/documents`)).json(),
        'documents',
      )
    expect(await list('sub-reader')).toEqual([
      { id: open, title: 'Open', hasChildren: true, editable: false, icon: null },
      { id: box, title: 'Box', hasChildren: false, editable: false, icon: null },
    ])
    expect(await list('sub-writer')).toEqual(
      expect.arrayContaining([
        { id: box, title: 'Box', hasChildren: true, editable: true, icon: null },
      ]),
    )
  })

  test('the collection list says the member’s role in each', async () => {
    const { as, call, team: collection } = await team()
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' })
    const roleIn = async (account: string, name: string) => {
      const list = field((await call(as(account), 'GET', '/api/collections')).json(), 'collections')
      const found: unknown = Array.isArray(list)
        ? list.find((item: unknown) => field(item, 'name') === name)
        : undefined
      return field(found, 'role')
    }
    expect(await roleIn('sub-reader', 'Team')).toBe('reader')
    expect(await roleIn('sub-writer', 'Team')).toBe('writer')
    expect(await roleIn('sub-coll-admin', 'Team')).toBe('admin')
    expect(await roleIn('sub-admin', 'Team')).toBe('admin')
    expect(await roleIn('sub-reader', 'Notes')).toBe('owner')
    expect(collection).not.toBe('')
  })

  test('a document says where it is, top first, and whether the member may edit it', async () => {
    const { as, call, team: collection, open } = await team()
    const child = idOf(
      await call(as('sub-writer'), 'POST', `/api/documents/${open}/documents`, { title: 'Child' }),
    )
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${child}`)).json()).toMatchObject({
      collectionId: collection,
      ancestors: [{ id: open, title: 'Open' }],
      editable: false,
    })
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${child}`)).json()).toMatchObject({
      editable: true,
    })
  })
})
