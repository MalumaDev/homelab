import { sql, type Kysely } from 'kysely'
import { describe, expect, test } from 'vitest'
import { paragraph, text } from '@homelab/editor-schema/everything'
import { database } from '../test/app.ts'
import { collab, eventually, type } from '../test/collab.ts'
import { team } from '../test/team.ts'
import { migrate } from '../storage/database.ts'
import { migrations } from '../storage/migrations/index.ts'
import type { DB } from '../storage/database-types.ts'
import { documentText } from './document-text.ts'
import { indexPending } from './search-index.ts'

// What the index holds for a document, column by column: the words stemmed in Italian and in English.
const indexed = async (db: Kysely<DB>, id: string) =>
  (
    await sql<
      Readonly<Record<string, string>>
    >`select title_it, title_en, text_it, text_en, tags_it, tags_en from search_index where document_id = ${id}`.execute(
      db,
    )
  ).rows[0]

// The search index (FR-F-01, FR-F-02, FR-F-05; decision-4, decision-27).
describe('search index', () => {
  test('AC-F-05-1 a word typed is in the index within the store’s debounce, by its Italian and English stems', async () => {
    const { db, open, connect } = await collab()
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'Riavviare i servizi')
    await eventually(
      async () => (await indexed(db, open))?.['text_it']?.includes('riavv') === true,
      5000,
    )
    const row = await indexed(db, open)
    expect(row?.['text_it']?.split(' ')).toEqual(expect.arrayContaining(['riavv', 'serviz']))
    expect(row?.['text_en']?.split(' ')).toEqual(expect.arrayContaining(['riavviar', 'servizi']))
  }, 10_000)

  test('a title renamed and tags given are indexed; accents removed after stemming', async () => {
    const { db, open, as, call } = await team()
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/title`, {
      title: 'Perché la città',
    })
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/tags`, { tags: ['services'] })
    await indexPending(db)
    const row = await indexed(db, open)
    expect(row?.['title_it']).toBe('perc la citt')
    expect(row?.['tags_en']).toBe('servic')
  })

  test('a document deleted leaves the index', async () => {
    const { db, open } = await team()
    await indexPending(db)
    expect(await indexed(db, open)).toBeDefined()
    await db.deleteFrom('documents').where('id', '=', open).execute()
    expect(await indexed(db, open)).toBeUndefined()
  })

  test('many documents marked at once leave room for requests between them (S10 step 1)', async () => {
    const { db } = await team()
    await sql`update documents set body = 'Riavviare i servizi'`.execute(db)
    await sql`insert or ignore into search_pending (document_id) select id from documents`.execute(
      db,
    )
    let finished = false
    const indexing = indexPending(db).then(() => {
      finished = true
    })
    // A timer stands for a request: it runs only when the indexer gives the turn back.
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })
    expect(finished).toBe(false)
    await indexing
  })

  test('every document written before the index is indexed once as it starts', async () => {
    const db = await database(
      undefined,
      Object.fromEntries(Object.entries(migrations).filter(([name]) => name < '0032')),
    )
    await sql`insert into members (id, subject, display_name, created_at, last_sign_in_at)
      values ('m', 's', 'M', '2026-11-06', '2026-11-06')`.execute(db)
    await sql`insert into collections (id, name, kind, storage, created_at)
      values ('c', 'C', 'shared', 'database', '2026-11-06')`.execute(db)
    await sql`insert into documents (id, collection_id, title, created_at, created_by, updated_at, body)
      values ('d', 'c', 'Servizi', '2026-11-06', 'm', '2026-11-06', 'Riavviare')`.execute(db)
    await migrate(db, migrations)
    await indexPending(db)
    expect((await indexed(db, 'd'))?.['text_it']).toBe('riavv')
  })
})

// The words a reader reads (FR-F-01, AC-F-01-3).
describe('document text', () => {
  test('AC-F-01-3 a mention by its name, the words of a link, never its address nor a mark', () => {
    const doc = {
      type: 'doc',
      content: [
        paragraph(
          text('See '),
          { type: 'mention', attrs: { id: 'm-1', label: 'Grace' } },
          text(' and '),
          text('the guide', [{ type: 'link', attrs: { href: 'https://example.org/runbook' } }]),
          text(' '),
          text('urgent', [{ type: 'bold' }]),
        ),
        paragraph(text('Next')),
      ],
    }
    expect(documentText(doc)).toBe('See Grace and the guide urgent Next')
  })
})
