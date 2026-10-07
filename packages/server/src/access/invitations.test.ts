import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// The reader owns a personal collection "Notes" with one document, "Plan" (FR-B-16).
const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const notes = idOf(
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
  )
  const plan = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Plan' }),
  )
  const sees = async (account: string) =>
    JSON.stringify((await call(as(account), 'GET', '/api/collections')).json()).includes('Notes')
  const invite = async (right: string, subject: object) =>
    call(as('sub-reader'), 'POST', `/api/collections/${notes}/invitations`, { right, subject })
  return { ...context, notes, plan, sees, invite }
}

const pendingOf = (body: unknown): unknown[] => {
  const list = field(body, 'invitations')
  return Array.isArray(list) ? list : []
}

describe('invitations to a personal collection (FR-A-19)', () => {
  test('AC-A-19-1 an invited member sees nothing before accepting, then reads and cannot edit, until the owner withdraws', async () => {
    const { as, call, memberId, notes, plan, sees, invite } = await setUp()
    const invitation = await invite('read', { kind: 'member', id: await memberId('sub-writer') })
    expect(invitation.statusCode).toBe(201)
    const id = idOf(invitation)
    expect(await sees('sub-writer')).toBe(false)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${plan}`)).statusCode).toBe(404)
    const pending = pendingOf((await call(as('sub-writer'), 'GET', '/api/invitations')).json())
    expect(pending).toEqual([
      { id, collection: { id: notes, name: 'Notes' }, from: 'Reader', right: 'read' },
    ])
    expect((await call(as('sub-writer'), 'POST', `/api/invitations/${id}/accept`)).statusCode).toBe(
      204,
    )
    expect(await sees('sub-writer')).toBe(true)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${plan}`)).statusCode).toBe(200)
    const added = await call(as('sub-writer'), 'POST', `/api/collections/${notes}/documents`, {
      title: 'Mine',
    })
    expect(added.statusCode).toBe(403)
    expect((await call(as('sub-reader'), 'DELETE', `/api/invitations/${id}`)).statusCode).toBe(204)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${plan}`)).statusCode).toBe(404)
  })

  test('AC-A-19-1 a declined invitation is gone for both', async () => {
    const { as, call, memberId, notes, invite } = await setUp()
    const id = idOf(await invite('edit', { kind: 'member', id: await memberId('sub-writer') }))
    expect(
      (await call(as('sub-writer'), 'POST', `/api/invitations/${id}/decline`)).statusCode,
    ).toBe(204)
    expect(pendingOf((await call(as('sub-writer'), 'GET', '/api/invitations')).json())).toEqual([])
    expect(
      pendingOf(
        (await call(as('sub-reader'), 'GET', `/api/collections/${notes}/invitations`)).json(),
      ),
    ).toEqual([])
  })

  test('AC-A-19-2 a group’s members, and one who joins it later, see the collection at once; one who leaves no longer does', async () => {
    const { as, call, notes, sees, invite, signInAgain } = await setUp()
    expect((await invite('read', { kind: 'group', name: 'editors' })).statusCode).toBe(201)
    expect(await sees('sub-writer')).toBe(true)
    expect(await sees('sub-outsider')).toBe(false)
    await signInAgain('sub-outsider', ['guests', 'editors'])
    expect(await sees('sub-outsider')).toBe(true)
    expect(
      (await call(as('sub-writer'), 'POST', `/api/collections/${notes}/leave`)).statusCode,
    ).toBe(204)
    expect(await sees('sub-writer')).toBe(false)
    expect(await sees('sub-outsider')).toBe(true)
  })

  test('AC-A-19-3 leaving the group at the provider ends group access from the next sign-in; an invitation by name stays', async () => {
    const { as, call, memberId, sees, invite, signInAgain } = await setUp()
    await invite('read', { kind: 'group', name: 'editors' })
    await signInAgain('sub-outsider', ['editors'])
    expect(await sees('sub-outsider')).toBe(true)
    await signInAgain('sub-outsider', ['guests'])
    expect(await sees('sub-outsider')).toBe(false)
    const id = idOf(await invite('read', { kind: 'member', id: await memberId('sub-writer') }))
    await call(as('sub-writer'), 'POST', `/api/invitations/${id}/accept`)
    await signInAgain('sub-writer', ['staff'])
    expect(await sees('sub-writer')).toBe(true)
  })

  test('AC-A-19-4 there is no way to open a personal collection to every member', async () => {
    const { as, call, notes, plan, invite } = await setUp()
    expect((await invite('read', { kind: 'everyone' })).statusCode).toBe(400)
    const everyone = [{ right: 'read', subject: { kind: 'everyone' } }]
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/collections/${notes}/roles`, { roles: everyone }))
        .statusCode,
    ).toBe(400)
    expect(
      (
        await call(as('sub-reader'), 'PUT', `/api/documents/${plan}/permissions`, {
          read: [{ kind: 'everyone' }],
          edit: null,
        })
      ).statusCode,
    ).toBe(400)
  })

  test('AC-D-09-1 an invitation whose audit entry cannot be written is not made', async () => {
    const { db, memberId, invite } = await setUp()
    const writer = await memberId('sub-writer')
    await sql`drop table audit`.execute(db)
    expect((await invite('read', { kind: 'member', id: writer })).statusCode).toBe(500)
    expect(await db.selectFrom('invitations').selectAll().execute()).toEqual([])
  })
})

describe('authorisation for the invitation routes (NFR-015)', () => {
  test('an invited reader, a collection administrator elsewhere, an administrator, a member with no role, then the owner', async () => {
    const { as, call, memberId, notes, invite } = await setUp()
    const accepted = idOf(
      await invite('read', { kind: 'member', id: await memberId('sub-writer') }),
    )
    await call(as('sub-writer'), 'POST', `/api/invitations/${accepted}/accept`)
    // The owner comes last, so the others meet the invitations as they were.
    const roles = ['sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider', 'sub-reader']
    const expected = [
      [
        'list a collection’s invitations',
        'GET',
        `/api/collections/${notes}/invitations`,
        undefined,
        [200, 404, 404, 404, 200],
      ],
      [
        'invite',
        'POST',
        `/api/collections/${notes}/invitations`,
        { right: 'read', subject: { kind: 'group', name: 'auditors' } },
        [403, 404, 404, 404, 201],
      ],
      ['withdraw', 'DELETE', `/api/invitations/${accepted}`, undefined, [403, 404, 404, 404, 204]],
    ] as const
    for (const [what, method, url, body, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url, body)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })
})
