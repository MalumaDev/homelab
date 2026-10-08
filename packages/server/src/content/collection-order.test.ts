import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const staffRead = { right: 'read', subject: { kind: 'group', name: 'staff' } }

// Two more shared collections the reader and the writer read, besides "Team"; listed by name until placed.
const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const ids: Record<string, string> = { Team: context.team }
  for (const name of ['Alpha', 'Beta']) {
    ids[name] = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name, kind: 'shared' }),
    )
    await call(as('sub-admin'), 'PUT', `/api/collections/${ids[name]}/roles`, {
      roles: [staffRead],
    })
  }
  const names = async (account: string) => {
    const list = field((await call(as(account), 'GET', '/api/collections')).json(), 'collections')
    return (Array.isArray(list) ? list : []).map((each: unknown) => field(each, 'name'))
  }
  const order = async (account: string, chosen: readonly string[]) =>
    call(as(account), 'PUT', '/api/me/collection-order', {
      ids: chosen.map((name) => ids[name] ?? name),
    })
  return { ...context, ids, names, order }
}

// Each member's own order of the collections in their sidebar (FR-B-22).
describe('the order of collections', () => {
  test('AC-B-22-1 one member puts the last collection first; the other still sees their own order', async () => {
    const { names, order } = await setUp()
    expect(await names('sub-writer')).toEqual(['Alpha', 'Beta', 'Team'])
    expect((await order('sub-writer', ['Team', 'Alpha', 'Beta'])).statusCode).toBe(204)
    expect(await names('sub-writer')).toEqual(['Team', 'Alpha', 'Beta'])
    expect(await names('sub-reader')).toEqual(['Alpha', 'Beta', 'Team'])
  })

  test('collections the member has not placed come after those they have, by name', async () => {
    const { as, call, names, order } = await setUp()
    await order('sub-writer', ['Team'])
    const added = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Aardvark', kind: 'shared' }),
    )
    await call(as('sub-admin'), 'PUT', `/api/collections/${added}/roles`, { roles: [staffRead] })
    expect(await names('sub-writer')).toEqual(['Team', 'Aardvark', 'Alpha', 'Beta'])
  })

  test('an order naming a collection the member may not read is refused, as one that does not exist', async () => {
    const { names, order } = await setUp()
    expect((await order('sub-outsider', ['Team'])).statusCode).toBe(404)
    expect((await order('sub-writer', ['00000000-0000-4000-8000-000000000000'])).statusCode).toBe(
      404,
    )
    expect((await order('sub-writer', ['Team', 'Team'])).statusCode).toBe(400)
    expect(await names('sub-writer')).toEqual(['Alpha', 'Beta', 'Team'])
  })

  test('without a session the order cannot be set', async () => {
    const { call, ids } = await setUp()
    expect(
      (await call('', 'PUT', '/api/me/collection-order', { ids: [ids['Team']] })).statusCode,
    ).toBe(401)
  })
})
