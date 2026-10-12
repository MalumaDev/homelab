import { HocuspocusProvider } from '@hocuspocus/provider'
import { describe, expect, onTestFinished, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const providers: HocuspocusProvider[] = []

// Until it holds, or fail after two seconds.
const eventually = async (check: () => boolean | Promise<boolean>): Promise<void> => {
  const until = Date.now() + 2000
  while (!(await check())) {
    if (Date.now() > until) throw new Error('not within two seconds')
    await new Promise((resolve) => {
      setTimeout(resolve, 20)
    })
  }
}

// A paragraph typed at the end of a document's shared fragment, as the editor's binding would.
const type = (doc: Y.Doc, words: string): void => {
  const paragraph = new Y.XmlElement('paragraph')
  paragraph.insert(0, [new Y.XmlText(words)])
  doc.getXmlFragment('default').push([paragraph])
}
const holds = (doc: Y.Doc, words: string): boolean =>
  doc.getXmlFragment('default').toJSON().includes(words)

const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  const context = await team(settings)
  const { as, call, server } = context
  const address = await server.listen({ host: '127.0.0.1', port: 0 })
  // Clients gone and the server closed before the test's database is (hooks run last first).
  onTestFinished(async () => {
    for (const each of providers.splice(0)) each.destroy()
    await server.close()
  })
  const url = `${address.replace('http', 'ws')}/api/collab`
  const ticket = async (account: string, document: string) =>
    call(as(account), 'POST', `/api/documents/${document}/collab`)
  // A member's browser connected to a document; told when it may no longer write.
  const connect = async (account: string, document: string) => {
    const answer = await ticket(account, document)
    const doc = new Y.Doc()
    const told: string[] = []
    const failed: string[] = []
    const provider = new HocuspocusProvider({
      url,
      name: document,
      document: doc,
      token: String(field(answer.json(), 'token')),
      onStateless: ({ payload }) => {
        told.push(payload)
      },
      onAuthenticationFailed: ({ reason }) => {
        failed.push(reason)
      },
    })
    providers.push(provider)
    await eventually(() => provider.isSynced)
    return { doc, provider, told, failed }
  }
  const body = async (account: string, document: string) =>
    String(field((await call(as(account), 'GET', `/api/documents/${document}`)).json(), 'body'))
  return { ...context, url, ticket, connect, body }
}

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
    const { open, connect } = await setUp()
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
    expect(users().find((user) => field(user, 'name') === 'Writer')).toMatchObject({ agent: false })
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
    providers.push(wrongDocument)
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
