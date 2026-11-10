// The documents each document links to (FR-F-14), written as its words are indexed, from what is stored; gone with
// the document linking. Every document is indexed again, so that those written before are read for their links.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const documentLinks: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('document_links')
      .addColumn('from_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('to_id', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint('document_links_key', ['from_id', 'to_id'])
      .execute()
    await db.schema.createIndex('document_links_to').on('document_links').column('to_id').execute()
    await sql`insert or ignore into search_pending (document_id) select id from documents`.execute(
      db,
    )
  },
}
