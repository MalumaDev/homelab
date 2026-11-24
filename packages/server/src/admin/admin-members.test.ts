import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team as setUp } from '../test/team.ts'

const listOf = (answer: unknown, key: string): unknown[] => {
  const list = field(answer, key)
  return Array.isArray(list) ? list.map((each: unknown) => each) : []
}

// Members and their groups for administrators (FR-G-11): as the provider last reported them, never changed here.
describe('members and groups', () => {
  test('AC-G-11-1 each member shows the groups last reported and their last sign-in; each group its members', async () => {
    const { as, call, signInAgain } = await setUp()
    // The provider moves Outsider from guests to staff; the list follows the last sign-in.
    await signInAgain('sub-outsider', ['staff'])
    const answer: unknown = (await call(as('sub-admin'), 'GET', '/api/admin/members')).json()
    const members = listOf(answer, 'members')
    expect(members.map((each) => [field(each, 'name'), field(each, 'groups')])).toEqual([
      ['Admin', ['kb-admins']],
      ['Collection admin', []],
      ['Outsider', ['staff']],
      ['Reader', ['staff']],
      ['Writer', ['staff', 'editors']],
    ])
    expect(members.every((each) => typeof field(each, 'lastSignInAt') === 'string')).toBe(true)
    const writer = members.find((each) => field(each, 'name') === 'Writer')
    expect(field(writer, 'email')).toBe('writer@example.test')
    expect(
      members.filter((each) => field(each, 'isAdmin') === true).map((each) => field(each, 'name')),
    ).toEqual(['Admin'])
    const groups = listOf(answer, 'groups').map((each) => [
      field(each, 'name'),
      field(each, 'members'),
    ])
    expect(groups).toEqual([
      ['editors', ['Writer']],
      ['kb-admins', ['Admin']],
      ['staff', ['Outsider', 'Reader', 'Writer']],
    ])
  })

  test('AC-G-11-1 there is no way to add a member or change a group in the system', async () => {
    const { as, call } = await setUp()
    for (const method of ['POST', 'PUT', 'DELETE'] as const)
      expect((await call(as('sub-admin'), method, '/api/admin/members')).statusCode).toBe(404)
  })

  test('the route answers each role as the rule says (NFR-015)', async () => {
    const { as, call } = await setUp()
    const roles = ['', 'sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-outsider', 'sub-admin']
    const got = []
    for (const role of roles)
      got.push((await call(role === '' ? '' : as(role), 'GET', '/api/admin/members')).statusCode)
    expect(got).toEqual([401, 403, 403, 403, 403, 200])
  })
})
