import { describe, expect, test } from 'vitest'
import { team } from '../test/team.ts'

// People's cards (FR-E-15): what a member who reads sees of another.
describe("a person's card", () => {
  test('AC-E-15-1 a reader opens a writer’s card: name, e-mail, groups and role in the collection', async () => {
    const { as, call, memberId, team: collection } = await team()
    const writer = await memberId('sub-writer')
    const card = await call(
      as('sub-reader'),
      'GET',
      `/api/people/${writer}?collection=${collection}`,
    )
    expect(card.statusCode).toBe(200)
    expect(card.json()).toEqual({
      id: writer,
      name: 'Writer',
      email: 'writer@example.test',
      groups: ['staff', 'editors'],
      role: 'writer',
    })
    const admin = await memberId('sub-coll-admin')
    expect(
      (await call(as('sub-reader'), 'GET', `/api/people/${admin}?collection=${collection}`)).json(),
    ).toMatchObject({ role: 'admin' })
  })

  test('AC-E-15-1 nothing of a collection the viewer may not read; no role where the person has none', async () => {
    const { as, call, memberId, team: collection } = await team()
    const writer = await memberId('sub-writer')
    // The outsider reads no part of Team: its roles are not theirs to see.
    expect(
      (
        await call(as('sub-outsider'), 'GET', `/api/people/${writer}?collection=${collection}`)
      ).json(),
    ).toMatchObject({ name: 'Writer', role: null })
    const outsider = await memberId('sub-outsider')
    expect(
      (
        await call(as('sub-reader'), 'GET', `/api/people/${outsider}?collection=${collection}`)
      ).json(),
    ).toMatchObject({ role: null })
    // Without a collection, no role.
    expect((await call(as('sub-reader'), 'GET', `/api/people/${writer}`)).json()).toMatchObject({
      role: null,
    })
  })

  test('every role; someone unknown is not found; no session, no card (NFR-015)', async () => {
    const { as, call, memberId, team: collection } = await team()
    const writer = await memberId('sub-writer')
    const got = []
    for (const role of ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider'])
      got.push(
        (await call(as(role), 'GET', `/api/people/${writer}?collection=${collection}`)).statusCode,
      )
    expect(got).toEqual([200, 200, 200, 200, 200])
    expect((await call(as('sub-reader'), 'GET', '/api/people/nobody')).statusCode).toBe(404)
    expect((await call('', 'GET', `/api/people/${writer}`)).statusCode).toBe(401)
  })
})
