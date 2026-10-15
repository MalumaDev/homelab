import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { collab, eventually } from '../test/collab.ts'
import { idOf, team } from '../test/team.ts'

// A passage as the browser sends it: two Yjs relative positions, base64, and the words.
const passage = { start: 'AAAA', end: 'AQAB', quote: 'Tag the release' }

// The identifiers of a thread's comments, first then replies.
const commentIds = (thread: unknown): string[] => {
  const comments = field(thread, 'comments')
  return Array.isArray(comments) ? comments.map((each: unknown) => String(field(each, 'id'))) : []
}

const setUp = async () => {
  const context = await team()
  const { as, call, open } = context
  const threads = async (account: string, document = open) =>
    call(as(account), 'GET', `/api/documents/${document}/comments`)
  const listed = async (account: string, document = open): Promise<unknown[]> => {
    const list = field((await threads(account, document)).json(), 'threads')
    return Array.isArray(list) ? list.map((each: unknown) => each) : []
  }
  const start = async (account: string, body: object, document = open) =>
    call(as(account), 'POST', `/api/documents/${document}/comments`, body)
  const reply = async (account: string, threadId: string, text: string) =>
    call(as(account), 'POST', `/api/threads/${threadId}/replies`, { text })
  return { ...context, threads, listed, start, reply }
}

// Comments on a document (FR-E-01 to FR-E-03, FR-E-16; decision-26).
describe('comments', () => {
  test('AC-E-01-1 a reader comments on a passage and on the whole document, and replies to a comment', async () => {
    const { start, reply, listed } = await setUp()
    const onPassage = await start('sub-reader', { text: 'Which release?', passage })
    expect(onPassage.statusCode).toBe(201)
    expect((await start('sub-reader', { text: 'Clear overall.' })).statusCode).toBe(201)
    expect((await reply('sub-reader', idOf(onPassage), 'The next one.')).statusCode).toBe(201)
    expect(await listed('sub-writer')).toMatchObject([
      {
        passage,
        resolved: null,
        comments: [
          { author: { name: 'Reader' }, text: 'Which release?', reactions: [] },
          { author: { name: 'Reader' }, text: 'The next one.' },
        ],
      },
      { passage: null, comments: [{ text: 'Clear overall.' }] },
    ])
  })

  test('AC-E-01-2 a comment of 4,001 characters is refused; comments go with their document through the trash', async () => {
    const { as, call, start, listed, open, db } = await setUp()
    expect((await start('sub-reader', { text: 'x'.repeat(4001) })).statusCode).toBe(400)
    expect((await start('sub-reader', { text: 'x'.repeat(4000) })).statusCode).toBe(201)
    // Nothing of a comment in the document: no version, no text (decision-26).
    const document = await db
      .selectFrom('documents')
      .select(['body', 'content'])
      .where('id', '=', open)
      .executeTakeFirstOrThrow()
    expect(`${document.body}${document.content ?? ''}`).not.toContain('xxxx')
    expect(
      await db.selectFrom('versions').select('id').where('document_id', '=', open).execute(),
    ).toEqual([])
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'trashed' })
    // In the trash: read, and no new comment (FR-B-07).
    expect(await listed('sub-reader')).toHaveLength(1)
    expect((await start('sub-reader', { text: 'Still here?' })).statusCode).toBe(403)
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'active' })
    expect(await listed('sub-reader')).toHaveLength(1)
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'trashed' })
    expect((await call(as('sub-writer'), 'DELETE', `/api/documents/${open}`)).statusCode).toBe(204)
    expect(await db.selectFrom('comments').select('id').execute()).toEqual([])
  })

  test('AC-E-02-1 a reaction from the fixed set is shown with who gave it, and taken back; another is refused', async () => {
    const { as, call, start, listed } = await setUp()
    const thread = idOf(await start('sub-writer', { text: 'Ship it?' }))
    const [first] = commentIds((await listed('sub-reader'))[0])
    const react = async (method: 'PUT' | 'DELETE', kind: string) =>
      call(as('sub-reader'), method, `/api/comments/${String(first)}/reactions/${kind}`)
    expect((await react('PUT', 'celebrate')).statusCode).toBe(204)
    expect(await listed('sub-writer')).toMatchObject([
      { id: thread, comments: [{ reactions: [{ kind: 'celebrate', by: [{ name: 'Reader' }] }] }] },
    ])
    expect((await react('DELETE', 'celebrate')).statusCode).toBe(204)
    expect(await listed('sub-writer')).toMatchObject([{ comments: [{ reactions: [] }] }])
    expect((await react('PUT', 'banana')).statusCode).toBe(400)
  })

  test('AC-E-03-1 a comment is deleted by its author or an administrator, by no one else', async () => {
    const { as, call, start, listed } = await setUp()
    await start('sub-writer', { text: 'One.' })
    await start('sub-writer', { text: 'Two.' })
    const [one, two] = (await listed('sub-reader')).map((thread) => commentIds(thread)[0])
    const remove = async (account: string, id: string | undefined) =>
      (await call(as(account), 'DELETE', `/api/comments/${String(id)}`)).statusCode
    expect(await remove('sub-reader', one)).toBe(403)
    expect(await remove('sub-coll-admin', one)).toBe(403)
    expect(await remove('sub-writer', one)).toBe(204)
    expect(await remove('sub-admin', two)).toBe(204)
    expect(await listed('sub-reader')).toEqual([])
  })

  test('AC-E-03-2 a comment with a reply is shown as deleted, the reply kept; the reply deleted, the thread is gone', async () => {
    const { as, call, start, reply, listed } = await setUp()
    const thread = idOf(await start('sub-writer', { text: 'Ship it?' }))
    await reply('sub-reader', thread, 'Yes.')
    const [first, answer] = commentIds((await listed('sub-reader'))[0])
    await call(as('sub-writer'), 'DELETE', `/api/comments/${String(first)}`)
    expect(await listed('sub-reader')).toMatchObject([
      { comments: [{ text: null, author: { name: 'Writer' } }, { text: 'Yes.' }] },
    ])
    await call(as('sub-reader'), 'DELETE', `/api/comments/${String(answer)}`)
    expect(await listed('sub-reader')).toEqual([])
  })

  test('AC-E-03-3 a whole thread is deleted by its first author or an administrator, not by a reply’s author', async () => {
    const { as, call, start, reply, listed } = await setUp()
    const first = idOf(await start('sub-writer', { text: 'Ship it?' }))
    await reply('sub-reader', first, 'Yes.')
    await reply('sub-coll-admin', first, 'Agreed.')
    const second = idOf(await start('sub-reader', { text: 'And this?' }))
    const remove = async (account: string, id: string) =>
      (await call(as(account), 'DELETE', `/api/threads/${id}`)).statusCode
    expect(await remove('sub-reader', first)).toBe(403)
    expect(await remove('sub-writer', first)).toBe(204)
    expect(await remove('sub-admin', second)).toBe(204)
    expect(await listed('sub-reader')).toEqual([])
  })

  test('AC-E-16-1 a reader resolves a thread and reopens it; it is kept with its replies meanwhile', async () => {
    const { as, call, start, reply, listed } = await setUp()
    const thread = idOf(await start('sub-writer', { text: 'Ship it?', passage }))
    await reply('sub-writer', thread, 'Shipped.')
    const resolve = async (resolved: boolean) =>
      call(as('sub-reader'), 'PUT', `/api/threads/${thread}/resolved`, { resolved })
    expect((await resolve(true)).statusCode).toBe(204)
    expect(await listed('sub-writer')).toMatchObject([
      {
        resolved: { by: { name: 'Reader' } },
        comments: [{ text: 'Ship it?' }, { text: 'Shipped.' }],
      },
    ])
    expect((await resolve(false)).statusCode).toBe(204)
    expect(await listed('sub-writer')).toMatchObject([{ resolved: null }])
  })

  test('comments answer each role as the rule says, a reader included (NFR-015, FR-A-10)', async () => {
    const { threads, start, secret } = await setUp()
    const expected: Record<string, number> = {
      'sub-outsider': 404,
      'sub-reader': 200,
      'sub-writer': 200,
      'sub-coll-admin': 200,
      'sub-admin': 200,
    }
    for (const [account, status] of Object.entries(expected)) {
      expect([account, (await threads(account)).statusCode]).toEqual([account, status])
      expect([account, (await start(account, { text: 'Hello.' })).statusCode]).toEqual([
        account,
        status === 200 ? 201 : status,
      ])
    }
    expect((await threads('')).statusCode).toBe(401)
    // A document the reader may not read has no comments for them.
    expect((await threads('sub-reader', secret)).statusCode).toBe(404)
    expect((await start('sub-reader', { text: 'Hi.' }, secret)).statusCode).toBe(404)
  })

  test('the pages open on a document are told when its comments change (decision-26)', async () => {
    const { as, call, connect, open } = await collab()
    const page = await connect('sub-reader', open)
    await eventually(() => page.provider.isSynced)
    await call(as('sub-writer'), 'POST', `/api/documents/${open}/comments`, { text: 'Look.' })
    await eventually(() => page.told.some((message) => message.includes('"comments"')))
  })
})
