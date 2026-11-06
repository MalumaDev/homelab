// The indexer (decision-27 point 4): the documents marked by the index's triggers, indexed outside the request
// that changed them, from what is stored (every store while a document is edited, HOMELAB_COLLAB_DEBOUNCE_MS).
import type { FastifyInstance } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { contentOf } from '../content/document-content.ts'
import type { DB } from '../storage/database-types.ts'
import { documentText } from './document-text.ts'
import { stems } from './words.ts'

const batch = 100

// One document's marks taken and its row written in one transaction: a change after it marks it again.
const indexOne = async (db: Kysely<DB>, id: string): Promise<void> => {
  await db.transaction().execute(async (trx) => {
    await trx.deleteFrom('search_pending').where('document_id', '=', id).execute()
    const row = await trx
      .selectFrom('documents')
      .select(['id', 'title', 'content', 'body'])
      .where('id', '=', id)
      .executeTakeFirst()
    await sql`delete from search_index where document_id = ${id}`.execute(trx)
    if (row === undefined) return
    const tags = await trx
      .selectFrom('document_tags')
      .select('tag')
      .where('document_id', '=', id)
      .orderBy('tag')
      .execute()
    const title = stems(row.title)
    const text = stems(documentText(contentOf(row, () => undefined)))
    const tagged = stems(tags.map((each) => each.tag).join(' '))
    await sql`insert into search_index (document_id, title_it, title_en, text_it, text_en, tags_it, tags_en)
      values (${id}, ${title.it}, ${title.en}, ${text.it}, ${text.en}, ${tagged.it}, ${tagged.en})`.execute(
      trx,
    )
  })
}

// Every marked document indexed, a batch at a time; how many were.
export const indexPending = async (db: Kysely<DB>): Promise<number> => {
  let done = 0
  for (;;) {
    const marked = await db
      .selectFrom('search_pending')
      .select('document_id')
      .limit(batch)
      .execute()
    for (const each of marked) await indexOne(db, each.document_id)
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
