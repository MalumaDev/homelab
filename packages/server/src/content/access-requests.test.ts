import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const told = async (account: string) => {
    const answer: unknown = (await call(as(account), 'GET', '/api/notifications')).json()
    const list = field(answer, 'notifications')
    return Array.isArray(list) ? list.map((each: unknown) => each) : []
  }
  const ask = async (account: string, document: string, note?: string) =>
    call(
      as(account),
      'POST',
      `/api/documents/${document}/access-requests`,
      note === undefined ? {} : { note },
    )
  return { ...context, told, ask }
}

// Asking for access to a document one may not read (FR-A-14): the same answer whether it exists or not; the
// collection's administrators told, or every system administrator when it has none, or a personal collection's
// owner; one request open; closed and told once access is given.
describe('access requests', () => {
  test('AC-A-14-1 a reader asks with a note: the collection’s administrator is told the document, the member and the note, no system administrator', async () => {
    const { ask, told, secret } = await setUp()
    expect((await ask('sub-reader', secret, 'For the release review.')).statusCode).toBe(204)
    expect(await told('sub-coll-admin')).toMatchObject([
      {
        kind: 'access-request',
        document: { id: secret, title: 'Secret' },
        actor: { name: 'Reader' },
        text: 'For the release review.',
      },
    ])
    expect(await told('sub-admin')).toEqual([])
    expect(await told('sub-writer')).toEqual([])
  })

  test('AC-A-14-1 a system administrator who is also the collection’s administrator is told as such', async () => {
    const { ask, told, secret, grant, memberId } = await setUp()
    await grant(null, 'admin', 'member', await memberId('sub-admin'))
    await ask('sub-reader', secret)
    expect(await told('sub-admin')).toMatchObject([{ kind: 'access-request' }])
    expect(await told('sub-coll-admin')).toMatchObject([{ kind: 'access-request' }])
  })

  test('AC-A-14-1 a shared collection with no administrator of its own: every system administrator is told', async () => {
    const { as, call, ask, told } = await setUp()
    const plain = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', {
        name: 'Plain',
        kind: 'shared',
        roles: [
          { right: 'read', subject: { kind: 'group', name: 'staff' } },
          { right: 'read', subject: { kind: 'group', name: 'editors' } },
        ],
      }),
    )
    const closed = idOf(
      await call(as('sub-admin'), 'POST', `/api/collections/${plain}/documents`, {
        title: 'Closed',
      }),
    )
    await call(as('sub-admin'), 'PUT', `/api/documents/${closed}/permissions`, {
      read: [{ kind: 'group', name: 'editors' }],
      edit: null,
    })
    await ask('sub-reader', closed, 'Please.')
    expect(await told('sub-admin')).toMatchObject([
      { kind: 'access-request', document: { title: 'Closed' } },
    ])
  })

  test('AC-A-14-2 a note longer than 200 characters keeps its first 200', async () => {
    const { ask, told, secret, db } = await setUp()
    expect((await ask('sub-reader', secret, 'x'.repeat(300))).statusCode).toBe(204)
    const row = await db.selectFrom('access_requests').select('note').executeTakeFirstOrThrow()
    expect(row.note).toHaveLength(200)
    expect(String(field((await told('sub-coll-admin'))[0], 'text'))).toHaveLength(200)
  })

  test('AC-A-14-3 a document that does not exist is answered alike and tells nobody; asked twice, one request', async () => {
    const { ask, told, secret, db } = await setUp()
    const missing = await ask('sub-reader', 'no-such-document', 'Please.')
    const hidden = await ask('sub-reader', secret, 'Please.')
    expect([missing.statusCode, missing.body]).toEqual([hidden.statusCode, hidden.body])
    expect((await ask('sub-reader', secret, 'Again.')).statusCode).toBe(204)
    expect(await db.selectFrom('access_requests').select('id').execute()).toHaveLength(1)
    expect(await told('sub-coll-admin')).toHaveLength(1)
    // One who may already read it is answered alike, and nothing is asked.
    expect((await ask('sub-writer', secret)).statusCode).toBe(204)
    expect(await db.selectFrom('access_requests').select('id').execute()).toHaveLength(1)
  })

  test('AC-A-14-4 a document in a personal collection: its owner is told, no administrator', async () => {
    const { as, call, ask, told } = await setUp()
    const notes = idOf(
      await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const page = idOf(
      await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, {
        title: 'Page',
      }),
    )
    expect((await ask('sub-writer', page, 'May I?')).statusCode).toBe(204)
    expect(await told('sub-reader')).toMatchObject([
      { kind: 'access-request', document: { title: 'Page' }, actor: { name: 'Writer' } },
    ])
    expect(await told('sub-admin')).toEqual([])
  })

  test('AC-A-14-5 a permission change that lets the member read closes the request and tells them', async () => {
    const { as, call, ask, told, secret, db } = await setUp()
    await ask('sub-reader', secret)
    // A change that does not let them read leaves it open.
    await call(as('sub-admin'), 'PUT', `/api/documents/${secret}/permissions`, {
      read: [{ kind: 'group', name: 'editors' }],
      edit: null,
    })
    expect(await told('sub-reader')).toEqual([])
    await call(as('sub-admin'), 'PUT', `/api/documents/${secret}/permissions`, {
      read: null,
      edit: null,
    })
    expect(await told('sub-reader')).toMatchObject([
      {
        kind: 'access-granted',
        document: { id: secret, title: 'Secret' },
        actor: { name: 'Admin' },
      },
    ])
    const row = await db.selectFrom('access_requests').select('closed_at').executeTakeFirstOrThrow()
    expect(row.closed_at).not.toBeNull()
  })

  test('AC-A-14-5 given in a personal collection by an accepted invitation', async () => {
    const { as, call, ask, told, memberId } = await setUp()
    const notes = idOf(
      await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const page = idOf(
      await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, {
        title: 'Page',
      }),
    )
    await ask('sub-writer', page)
    const invitation = idOf(
      await call(as('sub-reader'), 'POST', `/api/collections/${notes}/invitations`, {
        right: 'read',
        subject: { kind: 'member', id: await memberId('sub-writer') },
      }),
    )
    expect(await told('sub-writer')).toEqual([])
    await call(as('sub-writer'), 'POST', `/api/invitations/${invitation}/accept`)
    expect(await told('sub-writer')).toMatchObject([
      { kind: 'access-granted', document: { title: 'Page' } },
    ])
  })

  test('every role is answered alike; no session, no request (NFR-015)', async () => {
    const { as, call, open, secret } = await setUp()
    const got = []
    for (const role of ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider'])
      for (const document of [open, secret])
        got.push(
          (await call(as(role), 'POST', `/api/documents/${document}/access-requests`, {}))
            .statusCode,
        )
    expect(got).toEqual(Array.from({ length: 10 }, () => 204))
    expect(
      (await call('', 'POST', `/api/documents/${secret}/access-requests`, {})).statusCode,
    ).toBe(401)
  })
})
