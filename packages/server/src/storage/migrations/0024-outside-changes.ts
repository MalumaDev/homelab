// Changes made outside the system to a git collection's files (FR-C-06; decision-25 points 9 to 11): a version
// brought in names who made it outside (`Name <address>`, as git has it) instead of members; an overlap keeps,
// until it is resolved, the blocks changed on both sides, as the editor's JSON, and the commit that brought it.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const outsideChanges: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('versions').addColumn('outside', 'text').execute()
    await db.schema
      .createTable('overlaps')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('commit', 'text', (column) => column.notNull())
      .addColumn('base', 'text', (column) => column.notNull())
      .addColumn('ours', 'text', (column) => column.notNull())
      .addColumn('theirs', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('resolved_at', 'text')
      .execute()
    await db.schema
      .createIndex('overlaps_document')
      .on('overlaps')
      .columns(['document_id', 'created_at'])
      .execute()
  },
}
