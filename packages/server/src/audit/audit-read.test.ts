import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// An audit entry as the writer stores it, about a document.
const entry = (at: string, member: string, action: string, target: string, agent?: string) => ({
  at,
  actor_member: member,
  actor_agent: agent ?? null,
  action,
  target_kind: 'document',
  target_id: target,
  outcome: 'done',
})

// Entries written straight into the audit, as the system's actions would: two members, and an agent acting
// for one of them, over three days.
const setUp = async () => {
  const context = await team()
  const { db, memberId } = context
  const writer = await memberId('sub-writer')
  const admin = await memberId('sub-admin')
  // Only these: the team's own entries (sign-ins, creations) are from today, outside every range below.
  await db
    .insertInto('audit')
    .values([
      entry('2026-10-01T09:00:00.000Z', writer, 'document.create', 'doc-a'),
      entry('2026-10-02T09:00:00.000Z', admin, 'document.rename', 'doc-a'),
      entry('2026-10-02T10:00:00.000Z', writer, 'document.version', 'doc-b', 'token-1'),
      entry('2026-10-03T09:00:00.000Z', writer, 'document.version', 'doc-b', 'token-1'),
      entry('2026-10-03T10:00:00.000Z', writer, 'document.move', 'a,"b"\nc'),
      entry('2026-10-03T11:00:00.000Z', admin, 'document.rename', '=HYPERLINK("x")'),
    ])
    .execute()
  const read = async (account: string, query: string) =>
    context.call(context.as(account), 'GET', `/api/audit?${query}`)
  const exported = async (account: string, query: string) =>
    context.server.inject({
      method: 'GET',
      url: `/api/audit/export?${query}`,
      cookies: { homelab_session: context.as(account) },
    })
  return { ...context, writer, admin, read, exported }
}

const range = 'from=2026-10-02T00:00:00.000Z&to=2026-10-02T23:59:59.999Z'

describe('the audit read by administrators', () => {
  test('AC-D-11-1 filtered by the agent and a date range, only its entries in that range are shown', async () => {
    const { read, writer } = await setUp()
    const answer = await read('sub-admin', `agent=token-1&${range}`)
    expect(answer.statusCode).toBe(200)
    expect(answer.json()).toEqual({
      entries: [
        {
          id: expect.any(Number) as unknown,
          at: '2026-10-02T10:00:00.000Z',
          actor: { id: writer, name: 'Writer' },
          agent: 'token-1',
          action: 'document.version',
          target: { kind: 'document', id: 'doc-b', title: null },
          outcome: 'done',
        },
      ],
      next: null,
    })
  })

  test('AC-D-11-1 filtered by a member, a document and an action, newest first', async () => {
    const { read, admin } = await setUp()
    const byMember = field(
      (await read('sub-admin', `member=${admin}&to=2026-10-04T00:00:00.000Z`)).json(),
      'entries',
    )
    expect(byMember).toMatchObject([
      { target: { id: '=HYPERLINK("x")' } },
      { target: { id: 'doc-a' } },
    ])
    const byDocument = field((await read('sub-admin', 'document=doc-a')).json(), 'entries')
    expect(byDocument).toMatchObject([{ action: 'document.rename' }, { action: 'document.create' }])
    const byAction = field((await read('sub-admin', 'action=document.version')).json(), 'entries')
    expect(byAction).toMatchObject([
      { at: '2026-10-03T09:00:00.000Z' },
      { at: '2026-10-02T10:00:00.000Z' },
    ])
  })

  test('a page at a time: the next page starts where the last one ended', async () => {
    const { read } = await setUp()
    const first: unknown = (await read('sub-admin', 'to=2026-10-04T00:00:00.000Z&limit=4')).json()
    expect(field(first, 'entries')).toHaveLength(4)
    const next = field(first, 'next')
    expect(typeof next).toBe('number')
    const second: unknown = (
      await read('sub-admin', `to=2026-10-04T00:00:00.000Z&limit=4&before=${String(next)}`)
    ).json()
    expect(field(second, 'entries')).toMatchObject([
      { action: 'document.rename', at: '2026-10-02T09:00:00.000Z' },
      { action: 'document.create' },
    ])
    expect(field(second, 'next')).toBeNull()
  })

  test('AC-D-11-1 viewing and exporting the audit answer each role as the rule says (NFR-015)', async () => {
    const { read, exported } = await setUp()
    const expected: Record<string, number> = {
      'sub-outsider': 403,
      'sub-reader': 403,
      'sub-writer': 403,
      'sub-coll-admin': 403,
      'sub-admin': 200,
    }
    for (const [account, status] of Object.entries(expected)) {
      expect([account, (await read(account, '')).statusCode]).toEqual([account, status])
      expect([account, (await exported(account, '')).statusCode]).toEqual([account, status])
    }
    expect((await read('', '')).statusCode).toBe(401)
    expect((await exported('', '')).statusCode).toBe(401)
  })

  test('reading and exporting the audit are audited themselves (FR-D-07)', async () => {
    const { read, exported, db, admin } = await setUp()
    await read('sub-admin', 'action=document.create')
    await exported('sub-admin', 'action=document.create')
    const own = await db
      .selectFrom('audit')
      .select(['action', 'actor_member'])
      .where('action', 'in', ['audit.read', 'audit.export'])
      .orderBy('id')
      .execute()
    expect(own).toEqual([
      { action: 'audit.read', actor_member: admin },
      { action: 'audit.export', actor_member: admin },
    ])
  })
})

describe('the audit exported as CSV', () => {
  test('AC-D-11-1 AC-D-11-2 one line per entry the filters show, quoted as RFC 4180 says', async () => {
    const { exported, writer } = await setUp()
    const answer = await exported(
      'sub-admin',
      `member=${writer}&from=2026-10-02T00:00:00.000Z&to=2026-10-04T00:00:00.000Z`,
    )
    expect(answer.statusCode).toBe(200)
    expect(answer.headers['content-type']).toMatch(/^text\/csv/)
    expect(answer.headers['content-disposition']).toMatch(/attachment; filename="audit .*\.csv"/)
    expect(answer.body).toBe(
      [
        'time,actor,actor id,agent,action,target,target id,outcome',
        `2026-10-03T10:00:00.000Z,Writer,${writer},,document.move,document,"a,""b""\nc",done`,
        `2026-10-03T09:00:00.000Z,Writer,${writer},token-1,document.version,document,doc-b,done`,
        `2026-10-02T10:00:00.000Z,Writer,${writer},token-1,document.version,document,doc-b,done`,
        '',
      ].join('\r\n'),
    )
  })

  test('a value a spreadsheet would run as a formula is written as text', async () => {
    const { exported } = await setUp()
    const answer = await exported(
      'sub-admin',
      'action=document.rename&from=2026-10-03T00:00:00.000Z',
    )
    expect(answer.body).toContain(`,"'=HYPERLINK(""x"")",`)
  })

  test('each entry names its target while it exists: a document’s title, a collection’s name, a member’s', async () => {
    const { read, db, open, team: collection, writer, as, call } = await setUp()
    // A personal collection and its document: named to no one but their owner (FR-B-16).
    const notes = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Diary', kind: 'personal' }),
    )
    const plans = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${notes}/documents`, {
        title: 'Secret plans',
      }),
    )
    await db
      .insertInto('audit')
      .values(
        [
          ['document', open],
          ['collection', collection],
          ['member', writer],
          ['collection', notes],
          ['document', plans],
        ].map(([kind, id]) => ({
          at: '2026-09-01T09:00:00.000Z',
          actor_member: writer,
          actor_agent: null,
          action: 'named',
          target_kind: kind ?? '',
          target_id: id ?? '',
          outcome: 'done',
        })),
      )
      .execute()
    expect(field((await read('sub-admin', 'action=named')).json(), 'entries')).toMatchObject([
      { target: { kind: 'document', title: null } },
      { target: { kind: 'collection', title: null } },
      { target: { kind: 'member', title: 'Writer' } },
      { target: { kind: 'collection', title: 'Team' } },
      { target: { kind: 'document', title: 'Open' } },
    ])
  })
})
