// Collections and documents (FR-B-01, FR-B-04, FR-B-16; data-model.md).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const content: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('collections')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('name', 'text', (column) => column.notNull())
      .addColumn('kind', 'text', (column) =>
        column.notNull().check(sql`kind in ('personal', 'shared')`),
      )
      .addColumn('storage', 'text', (column) => column.notNull())
      // The owner of a personal collection; a shared one has none (FR-B-16).
      .addColumn('owner_id', 'text', (column) => column.references('members.id'))
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createTable('documents')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('parent_id', 'text', (column) => column.references('documents.id'))
      .addColumn('title', 'text', (column) => column.notNull())
      .addColumn('body', 'text', (column) => column.notNull().defaultTo(''))
      .addColumn('created_by', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('updated_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('documents_collection')
      .on('documents')
      .column('collection_id')
      .execute()
  },
}
