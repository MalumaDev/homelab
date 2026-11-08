import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'
import { indexPending } from './search-index.ts'

const sorted = (list: readonly unknown[]): string[] =>
  list.map(String).toSorted((a, b) => a.localeCompare(b))

const items = (value: unknown): unknown[] =>
  Array.isArray(value) ? value.map((each: unknown) => each) : []

const setUp = async () => {
  const context = await team()
  const { as, call, db, team: collection } = context
  // A document with this markdown, written as the editor would store it, then indexed.
  const write = async (id: string, body: string) => {
    await db.updateTable('documents').set({ body, content: null }).where('id', '=', id).execute()
    await indexPending(db)
  }
  const made = async (title: string, body = '') => {
    const id = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, { title }),
    )
    await write(id, body)
    return id
  }
  const search = async (account: string, query: string) => {
    const answer = await call(as(account), 'GET', `/api/search?${query}`)
    expect(answer.statusCode).toBe(200)
    return items(field(answer.json(), 'results'))
  }
  const titles = async (account: string, query: string) =>
    (await search(account, query)).map((each) => field(each, 'title'))
  return { ...context, write, made, search, titles }
}

// Search on the server (FR-F-01 to FR-F-04; decision-4, decision-27).
describe('search', () => {
  test('AC-F-01-1 a member finds what they may read, the archived marked, never the trashed nor another’s', async () => {
    const { as, call, db, open, secret, write, made, search, titles } = await setUp()
    await write(open, 'The firewall rules')
    await write(secret, 'The firewall keys')
    const trashed = await made('Old', 'The firewall before')
    const archived = await made('Kept', 'The firewall archive')
    await call(as('sub-writer'), 'PUT', `/api/documents/${trashed}/status`, { status: 'trashed' })
    await call(as('sub-writer'), 'PUT', `/api/documents/${archived}/status`, { status: 'archived' })
    await indexPending(db)
    expect(sorted(await titles('sub-reader', 'words=firewall'))).toEqual(['Kept', 'Open'])
    expect(sorted(await titles('sub-writer', 'words=firewall'))).toEqual(['Kept', 'Open', 'Secret'])
    expect(await titles('sub-outsider', 'words=firewall')).toEqual([])
    const marked = (await search('sub-reader', 'words=firewall')).map(
      (each) => `${String(field(each, 'title'))} ${String(field(each, 'archived'))}`,
    )
    expect(sorted(marked)).toEqual(['Kept true', 'Open false'])
  })

  test('AC-F-01-2 a word only in a tag finds the document', async () => {
    const { as, call, db, open, titles } = await setUp()
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/tags`, { tags: ['onboarding'] })
    await indexPending(db)
    expect(await titles('sub-reader', 'words=onboarding')).toEqual(['Open'])
  })

  test('AC-F-01-3 a mention’s name and a bold word are found; a link’s address and a comment are not', async () => {
    const { as, call, db, open, titles } = await setUp()
    const content = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'mention', attrs: { id: 'm-1', label: 'Grace' } },
            { type: 'text', text: ' ' },
            {
              type: 'text',
              text: 'the guide',
              marks: [{ type: 'link', attrs: { href: 'https://example.org/runbook' } }],
            },
            { type: 'text', text: ' ' },
            { type: 'text', text: 'urgent', marks: [{ type: 'bold' }] },
          ],
        },
      ],
    }
    await db
      .updateTable('documents')
      .set({ content: JSON.stringify(content) })
      .where('id', '=', open)
      .execute()
    await call(as('sub-writer'), 'POST', `/api/documents/${open}/comments`, {
      text: 'zanzibar',
    })
    await indexPending(db)
    for (const words of ['Grace', 'urgent'])
      expect(await titles('sub-reader', `words=${words}`)).toEqual(['Open'])
    for (const words of ['example.org', 'runbook', 'zanzibar'])
      expect(await titles('sub-reader', `words=${words}`)).toEqual([])
  })

  test('AC-F-02-1 the forms of a word, in Italian and in English, without case or accents', async () => {
    const { made, titles } = await setUp()
    await made('Riavvio', 'Perché riavviare i servizi')
    await made('Restart', 'Restarting services')
    expect(await titles('sub-reader', 'words=perche%20riavvio%20servizio')).toEqual(['Riavvio'])
    expect(await titles('sub-reader', 'words=restart%20service')).toEqual(['Restart'])
    expect(await titles('sub-reader', 'words=RIAVVIARE')).toEqual(['Riavvio'])
  })

  test('AC-F-03-1 a word in the title ranks above one in the text; each result says where, when, and marks the words', async () => {
    const { made, search, team: collection } = await setUp()
    await made('Notes', 'Once about backups and more')
    await made('Backups', 'How we keep them')
    const results = await search('sub-reader', 'words=backup')
    expect(results.map((each) => field(each, 'title'))).toEqual(['Backups', 'Notes'])
    expect(field(results[0], 'titleMarked')).toEqual([{ text: 'Backups', marked: true }])
    const notes = results[1]
    expect(field(field(notes, 'collection'), 'id')).toBe(collection)
    expect(field(field(notes, 'collection'), 'name')).toBe('Team')
    expect(typeof field(notes, 'updatedAt')).toBe('string')
    expect(field(notes, 'passage')).toEqual([
      { text: 'Once about ', marked: false },
      { text: 'backups', marked: true },
      { text: ' and more', marked: false },
    ])
  })

  test('AC-F-04-1 a collection, a tag or "created by me" narrow the words, and alone list documents', async () => {
    const { as, call, db, open, made, titles, team: collection } = await setUp()
    const other = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', {
        name: 'Other',
        kind: 'shared',
        roles: [{ right: 'read', subject: { kind: 'group', name: 'staff' } }],
      }),
    )
    await call(as('sub-admin'), 'POST', `/api/collections/${other}/documents`, {
      title: 'Elsewhere',
    })
    await made('Mine', 'disk')
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/tags`, { tags: ['ops'] })
    await db.updateTable('documents').set({ body: 'disk' }).where('id', '=', open).execute()
    await indexPending(db)
    expect(sorted(await titles('sub-reader', `collection=${collection}`))).toEqual(['Mine', 'Open'])
    expect(await titles('sub-reader', `collection=${other}`)).toEqual(['Elsewhere'])
    expect(await titles('sub-reader', 'tag=ops')).toEqual(['Open'])
    expect(await titles('sub-writer', 'mine=true')).toEqual(['Mine'])
    expect(await titles('sub-writer', 'words=disk&mine=true')).toEqual(['Mine'])
    expect(await titles('sub-reader', 'words=disk&tag=ops')).toEqual(['Open'])
  })

  test('AC-F-08-1 part of a title finds the documents, without case or accents, those starting with it first', async () => {
    const { made, titles } = await setUp()
    await made('Perché riavviare', 'nothing else')
    await made('Pre-release notes')
    await made('Release checklist')
    expect(await titles('sub-reader', 'title=PERCHE%20ria')).toEqual(['Perché riavviare'])
    expect(await titles('sub-reader', 'title=relea')).toEqual([
      'Release checklist',
      'Pre-release notes',
    ])
    expect(await titles('sub-outsider', 'title=relea')).toEqual([])
  })

  test('no words and no filter find nothing', async () => {
    const { titles } = await setUp()
    expect(await titles('sub-reader', '')).toEqual([])
  })
})
