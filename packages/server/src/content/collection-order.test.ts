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
  const move = async (
    account: string,
    moved: readonly string[],
    target: string,
    position: 'before' | 'after',
  ) =>
    call(as(account), 'PUT', '/api/me/collection-order', {
      ids: moved.map((name) => ids[name] ?? name),
      target: ids[target] ?? target,
      position,
    })
  return { ...context, ids, names, move }
}

// Each member's own order of the collections in their sidebar (FR-B-22).
describe('the order of collections', () => {
  test('AC-B-22-1 one member puts the last collection first; the other still sees their own order', async () => {
    const { names, move } = await setUp()
    expect(await names('sub-writer')).toEqual(['Alpha', 'Beta', 'Team'])
    expect((await move('sub-writer', ['Team'], 'Alpha', 'before')).statusCode).toBe(204)
    expect(await names('sub-writer')).toEqual(['Team', 'Alpha', 'Beta'])
    expect(await names('sub-reader')).toEqual(['Alpha', 'Beta', 'Team'])
  })

  test('two moves made from two places both stay: each is applied to the order as it is', async () => {
    const { names, move } = await setUp()
    await move('sub-writer', ['Beta'], 'Alpha', 'before')
    // Sent from a tab that still shows Alpha, Beta, Team.
    await move('sub-writer', ['Team'], 'Alpha', 'before')
    expect(await names('sub-writer')).toEqual(['Beta', 'Team', 'Alpha'])
  })

  test('two moves sent at the same moment both stay', async () => {
    const { names, move } = await setUp()
    await Promise.all([
      move('sub-writer', ['Beta'], 'Alpha', 'before'),
      move('sub-writer', ['Team'], 'Alpha', 'before'),
    ])
    const order = await names('sub-writer')
    expect(order.indexOf('Beta')).toBeLessThan(order.indexOf('Alpha'))
    expect(order.indexOf('Team')).toBeLessThan(order.indexOf('Alpha'))
  })

  test('a collection added later comes after those the member has placed', async () => {
    const { as, call, names, move } = await setUp()
    await move('sub-writer', ['Team'], 'Alpha', 'before')
    const added = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Aardvark', kind: 'shared' }),
    )
    await call(as('sub-admin'), 'PUT', `/api/collections/${added}/roles`, { roles: [staffRead] })
    expect(await names('sub-writer')).toEqual(['Team', 'Alpha', 'Beta', 'Aardvark'])
  })

  test('a move naming a collection the member may not read is refused, as one that does not exist', async () => {
    const { names, move } = await setUp()
    expect((await move('sub-outsider', ['Team'], 'Team', 'after')).statusCode).toBe(404)
    expect(
      (await move('sub-writer', ['00000000-0000-4000-8000-000000000000'], 'Team', 'after'))
        .statusCode,
    ).toBe(404)
    expect((await move('sub-writer', ['Team', 'Team'], 'Alpha', 'after')).statusCode).toBe(400)
    expect(await names('sub-writer')).toEqual(['Alpha', 'Beta', 'Team'])
  })

  test('a shared collection is not moved among personal ones', async () => {
    const { as, call, names, move } = await setUp()
    const notes = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    expect((await move('sub-writer', ['Team'], notes, 'before')).statusCode).toBe(400)
    expect(await names('sub-writer')).toEqual(['Alpha', 'Beta', 'Notes', 'Team'])
  })

  test('without a session the order cannot be set', async () => {
    const { call, ids } = await setUp()
    expect(
      (
        await call('', 'PUT', '/api/me/collection-order', {
          ids: [ids['Team']],
          target: ids['Alpha'],
          position: 'before',
        })
      ).statusCode,
    ).toBe(401)
  })
})
