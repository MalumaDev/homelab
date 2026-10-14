import { describe, expect, test } from 'vitest'
import { recordVersion } from '../realtime/versions.ts'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

const said = (words: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: words }] }],
})

const setUp = async () => {
  const context = await team()
  const { as, call, db, open, memberId } = context
  const writer = await memberId('sub-writer')
  const admin = await memberId('sub-admin')
  // Three versions, a minute apart: by the writer, by both, from outside a git collection's files.
  await recordVersion(db, open, said('First.'), [writer], '2026-10-14T09:00:00.000Z')
  await recordVersion(db, open, said('Second.'), [admin, writer], '2026-10-14T09:01:00.000Z')
  await recordVersion(
    db,
    open,
    said('Third.'),
    [],
    '2026-10-14T09:02:00.000Z',
    'Someone <s@example.test>',
  )
  const list = async (account: string) =>
    call(as(account), 'GET', `/api/documents/${open}/versions`)
  return { ...context, list }
}

// A document's history read (FR-D-03, AC-D-03-1): its versions listed, newest first, and any one opened.
describe('a document’s history', () => {
  test('AC-D-03-1 a reader lists the versions, each with its number, date and authors, and opens one', async () => {
    const { as, call, list } = await setUp()
    const answer = await list('sub-reader')
    expect(answer.statusCode).toBe(200)
    expect(answer.json()).toMatchObject({
      versions: [
        {
          number: 3,
          createdAt: '2026-10-14T09:02:00.000Z',
          authors: [],
          outside: 'Someone <s@example.test>',
        },
        { number: 2, authors: [{ name: 'Admin' }, { name: 'Writer' }], outside: null },
        { number: 1, authors: [{ name: 'Writer' }], restoredFrom: null },
      ],
    })
    const versions: unknown = field(answer.json(), 'versions')
    const first: unknown = Array.isArray(versions) ? versions[2] : undefined
    const opened = await call(
      as('sub-reader'),
      'GET',
      `/api/versions/${String(field(first, 'id'))}`,
    )
    expect(opened.statusCode).toBe(200)
    expect(opened.json()).toMatchObject({ number: 1, content: said('First.') })
  })

  test('the history answers each role as the rule says, a version as its document does (NFR-015)', async () => {
    const { as, call, list, secret, db } = await setUp()
    const expected: Record<string, number> = {
      'sub-outsider': 404,
      'sub-reader': 200,
      'sub-writer': 200,
      'sub-coll-admin': 200,
      'sub-admin': 200,
    }
    for (const [account, status] of Object.entries(expected))
      expect([account, (await list(account)).statusCode]).toEqual([account, status])
    expect((await list('')).statusCode).toBe(401)
    // A version of a document the reader may not read does not exist for them.
    await recordVersion(
      db,
      secret,
      said('Hidden.'),
      [],
      '2026-10-14T09:03:00.000Z',
      'Someone <s@example.test>',
    )
    const hidden = await db
      .selectFrom('versions')
      .select('id')
      .where('document_id', '=', secret)
      .executeTakeFirstOrThrow()
    expect((await call(as('sub-reader'), 'GET', `/api/versions/${hidden.id}`)).statusCode).toBe(404)
    expect((await call(as('sub-writer'), 'GET', `/api/versions/${hidden.id}`)).statusCode).toBe(200)
  })
})
