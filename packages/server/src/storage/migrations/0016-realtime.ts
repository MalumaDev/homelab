// Real-time editing (FR-C-02, FR-C-05, decision-2, decision-21): a document's Yjs state, its stored form, and
// the editor's JSON made from it; `documents.body` holds the markdown made from that.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const realtime: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('yjs_state')
      .addColumn('document_id', 'text', (column) =>
        column.primaryKey().notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('state', 'blob', (column) => column.notNull())
      .addColumn('updated_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema.alterTable('documents').addColumn('content', 'text').execute()
  },
}
