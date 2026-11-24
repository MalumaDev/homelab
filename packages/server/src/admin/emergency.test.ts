import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const listOf = (answer: unknown, key: string): unknown[] => {
  const list = field(answer, key)
  return Array.isArray(list) ? list.map((each: unknown) => each) : []
}

// A personal collection of the reader's with two documents and a share link; a clock the test moves.
const setUp = async () => {
  let at = new Date('2026-11-24T09:00:00.000Z')
  const context = await team({}, () => at)
  const { as, call } = context
  const notes = idOf(
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
  )
  const first = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Diary' }),
  )
  const second = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Plans' }),
  )
  const token = String(
    field((await call(as('sub-reader'), 'POST', `/api/documents/${first}/share`)).json(), 'token'),
  )
  const start = async (account: string, body: object) =>
    call(as(account), 'POST', `/api/admin/personal-collections/${notes}/emergency`, body)
  const later = (minutes: number) => {
    at = new Date(at.getTime() + minutes * 60_000)
  }
  return { ...context, notes, first, second, token, start, later }
}

// Emergency access to a personal collection (FR-A-20, FR-A-18).
describe('emergency access', () => {
  test('AC-A-20-1 refused without a reason; with one the collection is read, never edited, until the configured time runs out', async () => {
    const { as, call, notes, first, start, later, memberId } = await setUp()
    const answer: unknown = (
      await call(as('sub-admin'), 'GET', '/api/admin/personal-collections')
    ).json()
    expect(field(answer, 'minutes')).toBe(60)
    const listed = listOf(answer, 'collections')
    expect(listed).toEqual([
      {
        id: notes,
        name: 'Notes',
        owner: { id: await memberId('sub-reader'), name: 'Reader' },
        members: 1,
        emergency: null,
        archived: false,
      },
    ])
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${first}`)).statusCode).toBe(404)
    expect((await start('sub-admin', {})).statusCode).toBe(400)
    expect((await start('sub-admin', { reason: '   ' })).statusCode).toBe(400)
    const started = await start('sub-admin', { reason: 'Owner on leave, the payroll is due' })
    expect(started.statusCode).toBe(200)
    expect(started.json()).toEqual({
      startedAt: '2026-11-24T09:00:00.000Z',
      endsAt: '2026-11-24T10:00:00.000Z',
    })
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${first}`)).statusCode).toBe(200)
    // Among the collections the administrator opens, a reader's, while it lasts.
    const opened = listOf(
      (await call(as('sub-admin'), 'GET', '/api/collections')).json(),
      'collections',
    ).filter((each) => field(each, 'id') === notes)
    expect(opened.map((each) => field(each, 'role'))).toEqual(['reader'])
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/documents/${first}/title`, { title: 'Changed' }))
        .statusCode,
    ).toBe(403)
    expect(
      (
        await call(as('sub-admin'), 'POST', `/api/collections/${notes}/documents`, {
          title: 'Added',
        })
      ).statusCode,
    ).toBe(403)
    later(61)
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${first}`)).statusCode).toBe(404)
    expect(
      JSON.stringify((await call(as('sub-admin'), 'GET', '/api/collections')).json()),
    ).not.toContain(notes)
  })

  test('AC-A-20-2 the start with its reason and every document opened are audited, and the owner is told the reason', async () => {
    const { as, call, db, first, second, start } = await setUp()
    await start('sub-admin', { reason: 'Owner on leave, the payroll is due' })
    await call(as('sub-admin'), 'GET', `/api/documents/${first}`)
    await call(as('sub-admin'), 'GET', `/api/documents/${second}`)
    const audited = await db
      .selectFrom('audit')
      .leftJoin('emergency_access', 'emergency_access.id', 'audit.target_id')
      .select(['audit.action', 'audit.target_kind', 'audit.target_id', 'emergency_access.reason'])
      .where('audit.action', 'like', 'emergency.%')
      .orderBy('audit.id')
      .execute()
    expect(audited.map((row) => [row.action, row.target_kind])).toEqual([
      ['emergency.start', 'emergency'],
      ['emergency.read', 'document'],
      ['emergency.read', 'document'],
    ])
    expect(audited[0]?.reason).toBe('Owner on leave, the payroll is due')
    expect(audited.slice(1).map((row) => row.target_id)).toEqual([first, second])
    // The audit's reader names the start by its reason; never a personal collection's document by its title.
    const entries = listOf((await call(as('sub-admin'), 'GET', '/api/audit')).json(), 'entries')
    const shown = entries
      .filter((each) => String(field(each, 'action')).startsWith('emergency.'))
      .map((each) => field(field(each, 'target'), 'title'))
    expect(shown).toEqual([null, null, 'Owner on leave, the payroll is due'])
    const told = listOf(
      (await call(as('sub-reader'), 'GET', '/api/notifications')).json(),
      'notifications',
    ).map((each) => [
      field(each, 'kind'),
      field(each, 'text'),
      field(field(each, 'about'), 'title'),
    ])
    expect(told).toEqual([['emergency-access', 'Owner on leave, the payroll is due', 'Notes']])
    // Reading through emergency access is not the administrator's own reading.
    const home: unknown = (await call(as('sub-admin'), 'GET', '/api/home')).json()
    expect(JSON.stringify(home)).not.toContain(first)
  })

  test('AC-A-18-4 in emergency access the collection’s links are listed and one revoked: it stops working, audited, the owner told', async () => {
    const { as, call, db, server, notes, first, token, start } = await setUp()
    const links = `/api/admin/personal-collections/${notes}/shares`
    expect((await call(as('sub-admin'), 'GET', links)).statusCode).toBe(403)
    await start('sub-admin', { reason: 'A link leaks the payroll' })
    const listed = listOf((await call(as('sub-admin'), 'GET', links)).json(), 'shares')
    expect(listed.map((each) => [field(each, 'documentTitle'), field(each, 'views')])).toEqual([
      ['Diary', 0],
    ])
    const id = String(field(listed[0], 'id'))
    expect((await call(as('sub-admin'), 'DELETE', `/api/shares/${id}`)).statusCode).toBe(403)
    expect((await call(as('sub-admin'), 'DELETE', `${links}/${id}`)).statusCode).toBe(204)
    expect((await server.inject(`/api/public/shares/${token}`)).statusCode).toBe(404)
    const revoked = await db
      .selectFrom('audit')
      .select(['target_id'])
      .where('action', '=', 'share.revoke')
      .execute()
    expect(revoked).toEqual([{ target_id: first }])
    const kinds = listOf(
      (await call(as('sub-reader'), 'GET', '/api/notifications')).json(),
      'notifications',
    ).map((each) => field(each, 'kind'))
    expect(kinds).toEqual(['emergency-revoke', 'emergency-access'])
  })

  test('ended now, the collection can no longer be read', async () => {
    const { as, call, notes, first, start } = await setUp()
    await start('sub-admin', { reason: 'A check' })
    const end = `/api/admin/personal-collections/${notes}/emergency`
    expect((await call(as('sub-admin'), 'DELETE', end)).statusCode).toBe(204)
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${first}`)).statusCode).toBe(404)
    const listed = listOf(
      (await call(as('sub-admin'), 'GET', '/api/admin/personal-collections')).json(),
      'collections',
    )
    expect(field(listed[0], 'emergency')).toBeNull()
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call, notes } = await setUp()
    const base = `/api/admin/personal-collections/${notes}`
    const roles = ['', 'sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-outsider', 'sub-admin']
    const got = []
    for (const role of roles) {
      const session = role === '' ? '' : as(role)
      got.push([
        (await call(session, 'GET', '/api/admin/personal-collections')).statusCode,
        (await call(session, 'POST', `${base}/emergency`, { reason: 'A check' })).statusCode,
        (await call(session, 'GET', `${base}/shares`)).statusCode,
        (await call(session, 'DELETE', `${base}/emergency`)).statusCode,
      ])
    }
    expect(got).toEqual([
      [401, 401, 401, 401],
      [403, 403, 403, 403],
      [403, 403, 403, 403],
      [403, 403, 403, 403],
      [403, 403, 403, 403],
      [200, 200, 200, 204],
    ])
  })
})
