// The indexer (decision-27 point 4): the documents marked by the index's triggers, indexed outside the request
// that changed them, from what is stored (every store while a document is edited, HOMELAB_COLLAB_DEBOUNCE_MS);
// with them, the documents each links to (FR-F-14).
import type { FastifyInstance } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { contentOf } from '../content/document-content.ts'
import type { DB } from '../storage/database-types.ts'
import { documentText, linkedDocuments } from './document-text.ts'
import { stems } from './words.ts'

const batch = 100

// One document's mark taken and its row written, under its key: a change after it marks it again.
const indexOne = async (trx: Kysely<DB>, id: string): Promise<void> => {
  await trx.deleteFrom('search_pending').where('document_id', '=', id).execute()
  const row = await trx
    .selectFrom('documents')
    .select(['id', 'title', 'content', 'body'])
    .where('id', '=', id)
    .executeTakeFirst()
  // A deleted document's row and key went with it (the index's trigger).
  if (row === undefined) return
  await trx
    .insertInto('search_keys')
    .values({ document_id: id })
    .onConflict((conflict) => conflict.column('document_id').doNothing())
    .execute()
  const { key } = await trx
    .selectFrom('search_keys')
    .select('key')
    .where('document_id', '=', id)
    .executeTakeFirstOrThrow()
  const tags = await trx
    .selectFrom('document_tags')
    .select('tag')
    .where('document_id', '=', id)
    .orderBy('tag')
    .execute()
  const content = contentOf(row, () => undefined)
  const read = documentText(content)
  await trx.deleteFrom('document_links').where('from_id', '=', id).execute()
  const linked = [...linkedDocuments(content)]
  if (linked.length > 0)
    await trx
      .insertInto('document_links')
      .values(linked.map((to) => ({ from_id: id, to_id: to })))
      .execute()
  const title = stems(row.title)
  const text = stems(read)
  const tagged = stems(tags.map((each) => each.tag).join(' '))
  await sql`delete from search_index where rowid = ${key}`.execute(trx)
  await sql`insert into search_index (rowid, document_id, text, title_it, title_en, text_it, text_en, tags_it, tags_en)
    values (${key}, ${id}, ${read}, ${title.it}, ${title.en}, ${text.it}, ${text.en}, ${tagged.it}, ${tagged.en})`.execute(
    trx,
  )
}

// Every marked document indexed, each in a transaction of its own so that requests are answered between
// them; how many were.
export const indexPending = async (db: Kysely<DB>): Promise<number> => {
  let done = 0
  for (;;) {
    const marked = await db
      .selectFrom('search_pending')
      .select('document_id')
      .limit(batch)
      .execute()
    for (const each of marked) {
      await db.transaction().execute(async (trx) => indexOne(trx, each.document_id))
      // The driver answers at once, so awaiting it never lets a request in: the turn given back here (S10 step 1,
      // 10,000 documents marked at once held every request for 47 s).
      await new Promise((resolve) => {
        setImmediate(resolve)
      })
    }
    done += marked.length
    if (marked.length < batch) return done
  }
}

// The marks looked for every second, at start and while the server runs (FR-F-05: found within seconds).
// ponytail: a poll of one small table; a call from each writer instead if its cost ever shows in NFR-002.
export const registerSearchIndex = (app: FastifyInstance, db: Kysely<DB>): void => {
  let running = false
  const run = () => {
    if (running) return
    running = true
    indexPending(db)
      .catch((error: unknown) => {
        app.log.error({ err: error }, 'the search index was not brought up to date')
      })
      .finally(() => {
        running = false
      })
  }
  const every = setInterval(run, 1000)
  every.unref()
  app.addHook('onReady', (done) => {
    run()
    done()
  })
  app.addHook('onClose', (_instance, done) => {
    clearInterval(every)
    done()
  })
}
