import { HocuspocusProvider } from '@hocuspocus/provider'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { closedAtEnd, collab as setUp, eventually, holds, type } from '../test/collab.ts'
import { idOf } from '../test/team.ts'

// Real-time editing on the server (FR-C-03, FR-C-05, FR-C-12; decision-2, decision-21).
describe('real time', () => {
  test('two editors of one document see each other’s text', async () => {
    const { open, connect } = await setUp()
    const first = await connect('sub-writer', open)
    const second = await connect('sub-coll-admin', open)
    type(first.doc, 'from the first')
    await eventually(() => holds(second.doc, 'from the first'))
  })

  test('AC-C-05-1 what was typed is kept with no save: after everyone leaves it is in the document and comes back', async () => {
    const { open, connect, body } = await setUp()
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'kept without saving')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    writer.provider.destroy()
    await eventually(async () => (await body('sub-reader', open)).includes('kept without saving'))
    const again = await connect('sub-reader', open)
    expect(holds(again.doc, 'kept without saving')).toBe(true)
  })

  test('AC-C-09-2 once a document is stored, its clients are told how far each one’s changes are', async () => {
    const { open, connect } = await setUp({ HOMELAB_COLLAB_DEBOUNCE_MS: '100' })
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'kept')
    const own = Y.decodeStateVector(Y.encodeStateVector(writer.doc)).get(writer.doc.clientID) ?? 0
    await eventually(() =>
      writer.told.some((message) => {
        const said: unknown = JSON.parse(message)
        const clocks = field(said, 'clocks')
        return (
          field(said, 'type') === 'stored' &&
          Number(field(clocks, String(writer.doc.clientID))) >= own
        )
      }),
    )
  })

  test('a document written before real time opens with its text', async () => {
    const { db, open, connect } = await setUp()
    await db
      .updateTable('documents')
      .set({ body: 'Written **before**.' })
      .where('id', '=', open)
      .execute()
    const reader = await connect('sub-reader', open)
    expect(holds(reader.doc, 'Written')).toBe(true)
  })

  test('a reader’s connection is read-only: what they change reaches nobody', async () => {
    const { open, connect, body } = await setUp()
    const writer = await connect('sub-writer', open)
    const reader = await connect('sub-reader', open)
    type(reader.doc, 'a reader’s words')
    type(writer.doc, 'a writer’s words')
    await eventually(() => holds(reader.doc, 'a writer’s words'))
    expect(holds(writer.doc, 'a reader’s words')).toBe(false)
    writer.provider.destroy()
    reader.provider.destroy()
    await eventually(async () => (await body('sub-writer', open)).includes('a writer’s words'))
    expect(await body('sub-writer', open)).not.toContain('a reader’s words')
  })

  test('AC-C-12-1 an edit right taken away while typing: the next change is refused and the client is told', async () => {
    const { db, open, connect, body } = await setUp()
    const writer = await connect('sub-writer', open)
    const watcher = await connect('sub-coll-admin', open)
    type(writer.doc, 'before')
    await eventually(() => holds(watcher.doc, 'before'))
    await db
      .deleteFrom('permissions')
      .where('document_id', 'is', null)
      .where('right', '=', 'edit')
      .where('subject', '=', 'editors')
      .execute()
    type(writer.doc, 'after')
    await eventually(() => writer.told.some((message) => message.includes('read-only')))
    expect(holds(watcher.doc, 'after')).toBe(false)
    writer.provider.destroy()
    watcher.provider.destroy()
    await eventually(async () => (await body('sub-reader', open)).includes('before'))
    expect(await body('sub-reader', open)).not.toContain('after')
  })

  test('AC-C-04-1 who is here is told by the server, by the name of their session, never the one they claim', async () => {
    const { open, connect, memberId } = await setUp()
    const writer = await connect('sub-writer', open)
    const reader = await connect('sub-reader', open)
    writer.provider.setAwarenessField('user', {
      name: 'Someone else',
      color: '#000000',
      agent: true,
    })
    const users = () =>
      [...(reader.provider.awareness?.getStates().values() ?? [])].map((state) =>
        field(state, 'user'),
      )
    await eventually(() => users().some((user) => field(user, 'name') === 'Writer'))
    expect(users().map((user) => field(user, 'name'))).not.toContain('Someone else')
    expect(users().find((user) => field(user, 'name') === 'Writer')).toMatchObject({
      id: await memberId('sub-writer'),
      agent: false,
    })
  })

  test('a ticket opens one document once, for a short time, and nothing else', async () => {
    const { as, call, team: collection, open, url, ticket } = await setUp()
    const other = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
        title: 'Other',
      }),
    )
    const answer = await ticket('sub-writer', other)
    const doc = new Y.Doc()
    const failed: string[] = []
    const wrongDocument = new HocuspocusProvider({
      url,
      name: open,
      document: doc,
      token: String(field(answer.json(), 'token')),
      onAuthenticationFailed: ({ reason }) => {
        failed.push(reason)
      },
    })
    closedAtEnd(wrongDocument)
    await eventually(() => failed.length > 0)
  })

  test('two members leaving and arriving at once leave one copy with both their changes (hocuspocus#1169)', async () => {
    const { open, connect, body } = await setUp()
    const first = await connect('sub-writer', open)
    type(first.doc, 'first words')
    await eventually(() => first.provider.unsyncedChanges === 0)
    first.provider.destroy()
    const second = await connect('sub-coll-admin', open)
    type(second.doc, 'second words')
    await eventually(() => second.provider.unsyncedChanges === 0)
    second.provider.destroy()
    await eventually(async () => {
      const text = await body('sub-reader', open)
      return text.includes('first words') && text.includes('second words')
    })
  })

  test('tickets past the rate an address may ask in a minute are refused (NFR-012)', async () => {
    const { open, ticket } = await setUp({ HOMELAB_COLLAB_RATE: '2' })
    const statuses = []
    for (let n = 0; n < 3; n++) statuses.push((await ticket('sub-writer', open)).statusCode)
    expect(statuses).toEqual([200, 200, 429])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { open, secret, ticket } = await setUp()
    const expected: Record<string, readonly [number, boolean | undefined]> = {
      'sub-outsider': [404, undefined],
      'sub-reader': [200, true],
      'sub-writer': [200, false],
      'sub-coll-admin': [200, false],
      'sub-admin': [200, false],
    }
    for (const [account, [status, readOnly]] of Object.entries(expected)) {
      const answer = await ticket(account, open)
      expect([answer.statusCode, field(answer.json(), 'readOnly')]).toEqual([status, readOnly])
    }
    expect((await ticket('sub-reader', secret)).statusCode).toBe(404)
    expect((await ticket('', open)).statusCode).toBe(401)
  })
})
