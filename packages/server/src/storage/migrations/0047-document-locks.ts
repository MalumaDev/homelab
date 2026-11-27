// Locks on documents (FR-C-16): one per document, its editor, whom it keeps to reading (everyone else, only agents,
// or everyone but its editor's agents) and until when; removed when it ends, by itself, by its editor or by a
// collection administrator.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const documentLocks: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('document_locks')
      .addColumn('document_id', 'text', (column) =>
        column.primaryKey().references('documents.id').onDelete('cascade'),
      )
      .addColumn('member_id', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('keep_out', 'text', (column) => column.notNull())
      .addColumn('until', 'text', (column) => column.notNull())
      .execute()
  },
}
