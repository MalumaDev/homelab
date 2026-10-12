// A document's versions (FR-D-01, FR-D-02): when, by whom (a member, or an agent with the member it acts for,
// from S8), and the editor's JSON as it was, lossless (FR-C-02, decision-21).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const versions: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('versions')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('author_member', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('author_agent', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('content', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('versions_document')
      .on('versions')
      .columns(['document_id', 'created_at'])
      .execute()
  },
}
