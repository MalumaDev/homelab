import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const listOf = (answer: unknown, key: string): unknown[] => {
  const list = field(answer, key)
  return Array.isArray(list) ? list.map((each: unknown) => each) : []
}

// A personal collection of the reader's with a document and a share link.
const setUp = async () => {
  const context = await team({}, () => new Date('2026-11-24T09:00:00.000Z'))
  const { as, call } = context
  const notes = idOf(
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
  )
  const diary = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Diary' }),
  )
  const token = String(
    field((await call(as('sub-reader'), 'POST', `/api/documents/${diary}/share`)).json(), 'token'),
  )
  const base = `/api/admin/personal-collections/${notes}`
  const told = async (account: string) =>
    listOf((await call(as(account), 'GET', '/api/notifications')).json(), 'notifications').map(
      (each) => [field(each, 'kind'), field(each, 'text')],
    )
  const reasons = async (action: string) =>
    context.db
      .selectFrom('audit')
      .innerJoin('collection_changes', 'collection_changes.id', 'audit.target_id')
      .select(['audit.target_kind', 'collection_changes.reason'])
      .where('audit.action', '=', action)
      .execute()
  const listed = async (account: string) =>
    listOf((await call(as(account), 'GET', '/api/collections')).json(), 'collections').filter(
      (each) => field(each, 'id') === notes,
    )
  return { ...context, notes, diary, token, base, told, reasons, listed }
}

// A personal collection given to another member or archived by an administrator (FR-B-17).
describe('a personal collection given away or archived', () => {
  test('AC-B-17-1 refused to oneself or without a reason; given with one, the member owns it, nothing read, audited, both told', async () => {
    const { as, call, db, base, notes, diary, told, reasons, listed, memberId } = await setUp()
    const writer = await memberId('sub-writer')
    const give = async (body: object) => call(as('sub-admin'), 'POST', `${base}/owner`, body)
    expect((await give({ to: await memberId('sub-admin'), reason: 'A check' })).statusCode).toBe(
      400,
    )
    expect((await give({ to: writer })).statusCode).toBe(400)
    expect((await give({ to: writer, reason: '  ' })).statusCode).toBe(400)
    expect((await give({ to: 'nobody', reason: 'Left the team' })).statusCode).toBe(404)
    const before = await db.selectFrom('audit').select('id').execute()
    expect((await give({ to: writer, reason: 'Left the team' })).statusCode).toBe(204)
    expect((await listed('sub-writer')).map((each) => field(each, 'role'))).toEqual(['owner'])
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${diary}`)).statusCode).toBe(200)
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${diary}`)).statusCode).toBe(404)
    const admin = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('actor_member', '=', await memberId('sub-admin'))
      .where(
        'id',
        'not in',
        before.map((row) => row.id ?? 0),
      )
      .execute()
    expect(admin).toEqual([{ action: 'collection.give', target_kind: 'collection-change' }])
    expect(await reasons('collection.give')).toEqual([
      { target_kind: 'collection-change', reason: 'Left the team' },
    ])
    expect(await told('sub-reader')).toEqual([['collection-given', 'Left the team']])
    expect(await told('sub-writer')).toEqual([['collection-given', 'Left the team']])
    const entries = listOf((await call(as('sub-admin'), 'GET', '/api/audit')).json(), 'entries')
    expect(entries.map((each) => field(field(each, 'target'), 'title'))).toContain('Left the team')
    expect(notes).not.toBe('')
  })

  test('AC-B-17-2 archived: in no sidebar, read from the Archive page, unchanged, its link stopped; restored, changed again; audited, the owner told', async () => {
    const { as, call, server, base, notes, diary, token, told, reasons, listed } = await setUp()
    const archive = async (body: object) => call(as('sub-admin'), 'PUT', `${base}/archived`, body)
    expect((await archive({ archived: true })).statusCode).toBe(400)
    expect((await archive({ archived: true, reason: 'Project over' })).statusCode).toBe(204)
    expect((await listed('sub-reader')).map((each) => field(each, 'archived'))).toEqual([true])
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${diary}`)).statusCode).toBe(200)
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/documents/${diary}/title`, { title: 'Changed' }))
        .statusCode,
    ).toBe(403)
    expect(
      (
        await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, {
          title: 'Added',
        })
      ).statusCode,
    ).toBe(403)
    expect((await server.inject(`/api/public/shares/${token}`)).statusCode).toBe(404)
    const listedForAdmin = listOf(
      (await call(as('sub-admin'), 'GET', '/api/admin/personal-collections')).json(),
      'collections',
    )
    expect(listedForAdmin.map((each) => field(each, 'archived'))).toEqual([true])
    expect((await archive({ archived: false, reason: 'Needed again' })).statusCode).toBe(204)
    expect((await listed('sub-reader')).map((each) => field(each, 'archived'))).toEqual([false])
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/documents/${diary}/title`, { title: 'Changed' }))
        .statusCode,
    ).toBe(204)
    expect((await server.inject(`/api/public/shares/${token}`)).statusCode).toBe(200)
    expect(await reasons('collection.archive')).toEqual([
      { target_kind: 'collection-change', reason: 'Project over' },
    ])
    expect(await reasons('collection.restore')).toEqual([
      { target_kind: 'collection-change', reason: 'Needed again' },
    ])
    expect(await told('sub-reader')).toEqual([
      ['collection-restored', 'Needed again'],
      ['collection-archived', 'Project over'],
    ])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call, base, memberId } = await setUp()
    const writer = await memberId('sub-writer')
    const roles = ['', 'sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-outsider', 'sub-admin']
    const got = []
    for (const role of roles) {
      const session = role === '' ? '' : as(role)
      got.push([
        (await call(session, 'PUT', `${base}/archived`, { archived: true, reason: 'A check' }))
          .statusCode,
        (await call(session, 'PUT', `${base}/archived`, { archived: false, reason: 'A check' }))
          .statusCode,
        (await call(session, 'POST', `${base}/owner`, { to: writer, reason: 'A check' }))
          .statusCode,
      ])
    }
    expect(got).toEqual([
      [401, 401, 401],
      [403, 403, 403],
      [403, 403, 403],
      [403, 403, 403],
      [403, 403, 403],
      [204, 204, 204],
    ])
  })
})
