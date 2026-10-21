// A member's requests for access to a document they may not read (FR-A-14): one open per member and document,
// closed when a permission change lets them read it. Gone with their member or document.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const accessRequests: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('access_requests')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('note', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('closed_at', 'text')
      .execute()
    await db.schema
      .createIndex('access_requests_document')
      .on('access_requests')
      .columns(['document_id', 'closed_at'])
      .execute()
  },
}
