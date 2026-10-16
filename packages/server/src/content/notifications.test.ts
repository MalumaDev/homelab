import * as Y from 'yjs'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { collab, eventually, type } from '../test/collab.ts'
import type { Delivered } from './notifications.ts'

const mention = (label: string, id: string) => `[@${label}](mention:${encodeURIComponent(id)})`

const setUp = async () => {
  const delivered: Delivered[] = []
  const context = await collab({}, () => new Date(), [
    (each) => {
      delivered.push(each)
    },
  ])
  const { as, call, open, db } = context
  const list = async (account: string) => {
    const answer: unknown = (await call(as(account), 'GET', '/api/notifications')).json()
    const items = field(answer, 'notifications')
    return {
      unread: Number(field(answer, 'unread')),
      notifications: Array.isArray(items) ? items.map((each: unknown) => each) : [],
    }
  }
  const comment = async (account: string, text: string, document = open) =>
    call(as(account), 'POST', `/api/documents/${document}/comments`, { text })
  const versions = async (document = open) =>
    (await db.selectFrom('versions').select('id').where('document_id', '=', document).execute())
      .length
  // A member edits the document in real time, and leaves; a version is recorded (FR-D-01).
  const edit = async (account: string, change: (doc: Y.Doc) => void, document = open) => {
    const before = await versions(document)
    const editing = await context.connect(account, document)
    change(editing.doc)
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await eventually(async () => (await versions(document)) > before)
  }
  return { ...context, delivered, list, comment, edit }
}

// A mention of `id` added to the end of the document, as the editor's binding puts it in.
const mentioning = (id: string, label: string) => (doc: Y.Doc) => {
  const paragraph = new Y.XmlElement('paragraph')
  const node = new Y.XmlElement('mention')
  node.setAttribute('id', id)
  node.setAttribute('label', label)
  paragraph.insert(0, [new Y.XmlText('Ask '), node])
  doc.getXmlFragment('default').push([paragraph])
}

// Notifications and subscriptions (FR-E-06 to FR-E-11): one writer, which checks who may read the document when
// it sends, and the channels behind it, the system's list first.
describe('notifications', () => {
  test('AC-E-06-1 a member mentioned and in a group mentioned too is notified once, as is the group’s third member', async () => {
    const { comment, list, memberId, signInAgain } = await setUp()
    await signInAgain('sub-coll-admin', ['staff'])
    const reader = await memberId('sub-reader')
    const said = `Look ${mention('Reader', reader)} and ${mention('staff', 'group:staff')}`
    expect((await comment('sub-writer', said)).statusCode).toBe(201)
    expect((await list('sub-reader')).notifications).toMatchObject([
      {
        kind: 'mention',
        document: { title: 'Open' },
        actor: { name: 'Writer' },
        text: 'Look @Reader and @staff',
        read: false,
      },
    ])
    expect((await list('sub-coll-admin')).notifications).toHaveLength(1)
    // Not its author, though in the group.
    expect((await list('sub-writer')).notifications).toEqual([])
  })

  test('AC-E-06-1 a group’s member who signed out is still reached, as known from their last sign-in', async () => {
    const { as, call, comment, list, signInAgain } = await setUp()
    await call(as('sub-reader'), 'POST', '/auth/logout')
    await comment('sub-writer', mention('staff', 'group:staff'))
    await signInAgain('sub-reader', ['staff'])
    expect((await list('sub-reader')).notifications).toMatchObject([{ kind: 'mention' }])
  })

  test('AC-E-06-2 a mention added to a document notifies once, not again on two later versions', async () => {
    const { edit, list, memberId } = await setUp()
    await edit('sub-writer', mentioning(await memberId('sub-reader'), 'Reader'))
    await edit('sub-writer', (doc) => {
      type(doc, 'More.')
    })
    await edit('sub-writer', (doc) => {
      type(doc, 'And more.')
    })
    expect((await list('sub-reader')).notifications).toMatchObject([
      { kind: 'mention', document: { title: 'Open' }, actor: { name: 'Writer' }, text: null },
    ])
  })

  test('AC-E-07-1 a follower is notified of a version by someone else, and not of their own', async () => {
    const { as, call, open, edit, list } = await setUp()
    for (const account of ['sub-reader', 'sub-writer'])
      expect(
        (await call(as(account), 'PUT', `/api/documents/${open}/subscription`)).statusCode,
      ).toBe(204)
    expect(
      field(
        (await call(as('sub-reader'), 'GET', `/api/documents/${open}/subscription`)).json(),
        'subscribed',
      ),
    ).toBe(true)
    await edit('sub-writer', (doc) => {
      type(doc, 'Changed.')
    })
    expect((await list('sub-reader')).notifications).toMatchObject([
      { kind: 'version', document: { title: 'Open' }, actor: { name: 'Writer' } },
    ])
    expect((await list('sub-writer')).notifications).toEqual([])
    // Unsubscribed, the next version is not told.
    expect(
      (await call(as('sub-reader'), 'DELETE', `/api/documents/${open}/subscription`)).statusCode,
    ).toBe(204)
    await edit('sub-writer', (doc) => {
      type(doc, 'Again.')
    })
    expect((await list('sub-reader')).notifications).toHaveLength(1)
  })

  test('AC-E-07-1 a comment on a document a member commented on notifies them, once', async () => {
    const { comment, list, memberId } = await setUp()
    await comment('sub-reader', 'First.')
    await comment('sub-writer', `Agreed, ${mention('Reader', await memberId('sub-reader'))}.`)
    expect((await list('sub-reader')).notifications).toMatchObject([{ kind: 'mention' }])
    await comment('sub-writer', 'One more.')
    expect((await list('sub-reader')).notifications).toMatchObject([
      { kind: 'comment', text: 'One more.' },
      { kind: 'mention' },
    ])
  })

  test('AC-E-08-1 a member mentioned on a document they may not read gets nothing, on any channel', async () => {
    const { comment, list, memberId, secret, delivered } = await setUp()
    const reader = await memberId('sub-reader')
    expect(
      (await comment('sub-writer', `Hi ${mention('Reader', reader)}`, secret)).statusCode,
    ).toBe(201)
    expect((await list('sub-reader')).notifications).toEqual([])
    expect(delivered.filter((each) => each.memberId === reader)).toEqual([])
  })

  test('AC-E-08-1 a comment’s text is cut to 200 characters', async () => {
    const { comment, list, memberId } = await setUp()
    await comment(
      'sub-writer',
      `${mention('Reader', await memberId('sub-reader'))} ${'x'.repeat(400)}`,
    )
    const [first] = (await list('sub-reader')).notifications
    expect(String(field(first, 'text'))).toHaveLength(200)
  })

  test('AC-E-09-1 the 200 newest are kept and listed newest first; one and then all marked read', async () => {
    const { as, call, comment, list, memberId } = await setUp()
    const reader = mention('Reader', await memberId('sub-reader'))
    for (let n = 1; n <= 201; n += 1) await comment('sub-writer', `${reader} ${n}`)
    const { notifications, unread } = await list('sub-reader')
    expect(notifications).toHaveLength(200)
    expect(unread).toBe(200)
    expect(field(notifications[0], 'text')).toBe('@Reader 201')
    expect(field(notifications[199], 'text')).toBe('@Reader 2')
    const one = String(field(notifications[0], 'id'))
    expect((await call(as('sub-reader'), 'PUT', `/api/notifications/${one}/read`)).statusCode).toBe(
      204,
    )
    expect((await list('sub-reader')).unread).toBe(199)
    // Another member's notification is not theirs to mark.
    expect((await call(as('sub-writer'), 'PUT', `/api/notifications/${one}/read`)).statusCode).toBe(
      404,
    )
    expect((await call(as('sub-reader'), 'PUT', '/api/notifications/read')).statusCode).toBe(204)
    expect((await list('sub-reader')).unread).toBe(0)
  }, 60_000)

  test('AC-E-10-1 following a document one may not read is refused', async () => {
    const { as, call, secret } = await setUp()
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/documents/${secret}/subscription`)).statusCode,
    ).toBe(404)
    expect(
      (await call(as('sub-reader'), 'GET', `/api/documents/${secret}/subscription`)).statusCode,
    ).toBe(404)
  })

  test('AC-E-11-1 AC-E-11-2 a second channel receives exactly what the system lists, for the same members', async () => {
    const { comment, list, memberId, delivered, signInAgain } = await setUp()
    await signInAgain('sub-coll-admin', ['staff'])
    await comment('sub-writer', mention('staff', 'group:staff'))
    await comment('sub-reader', 'Seen.')
    const shown = []
    for (const account of [
      'sub-reader',
      'sub-coll-admin',
      'sub-writer',
      'sub-admin',
      'sub-outsider',
    ])
      for (const each of (await list(account)).notifications)
        shown.push({ memberId: await memberId(account), id: String(field(each, 'id')) })
    expect(
      delivered
        .map((each) => ({ memberId: each.memberId, id: each.notification.id }))
        .toSorted((one, other) => one.id.localeCompare(other.id)),
    ).toEqual(shown.toSorted((one, other) => one.id.localeCompare(other.id)))
    expect(shown.length).toBeGreaterThan(0)
  })

  test('every role on each route (NFR-015)', async () => {
    const { as, call, open, secret } = await setUp()
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const expected = [
      ['list', 'GET', '/api/notifications', [200, 200, 200, 200, 200]],
      ['mark all read', 'PUT', '/api/notifications/read', [204, 204, 204, 204, 204]],
      ['follow', 'PUT', `/api/documents/${open}/subscription`, [204, 204, 204, 204, 404]],
      [
        'follow narrowed',
        'PUT',
        `/api/documents/${secret}/subscription`,
        [404, 204, 204, 204, 404],
      ],
      ['followed?', 'GET', `/api/documents/${secret}/subscription`, [404, 200, 200, 200, 404]],
      ['stop', 'DELETE', `/api/documents/${secret}/subscription`, [404, 204, 204, 204, 404]],
    ] as const
    for (const [what, method, url, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })

  test('notifications and subscriptions answer only a member with a session', async () => {
    const { call, open } = await setUp()
    expect((await call('', 'GET', '/api/notifications')).statusCode).toBe(401)
    expect((await call('', 'PUT', `/api/documents/${open}/subscription`)).statusCode).toBe(401)
  })
})
