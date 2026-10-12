// A document's versions (FR-D-01, FR-D-02): when, the editor's JSON as it was, lossless (FR-C-02,
// decision-21), and its authors: every member, or agent with the member it acts for (from S8), who changed it
// since the version before, in the order of their first change.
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
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('content', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('versions_document')
      .on('versions')
      .columns(['document_id', 'created_at'])
      .execute()
    await db.schema
      .createTable('version_authors')
      .addColumn('version_id', 'text', (column) =>
        column.notNull().references('versions.id').onDelete('cascade'),
      )
      .addColumn('position', 'integer', (column) => column.notNull())
      .addColumn('member_id', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('agent', 'text')
      .addPrimaryKeyConstraint('version_authors_key', ['version_id', 'position'])
      .execute()
  },
}
