// A personal collection given to another member, archived or restored by an administrator (FR-B-17): who, why and
// when. The audit's `collection.give`, `collection.archive` and `collection.restore` name the row, so the audit shows
// the reason. An archived collection is read-only for everyone and in no sidebar, from `archived_at` until restored.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const collectionChanges: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('collections').addColumn('archived_at', 'text').execute()
    await db.schema
      .createTable('collection_changes')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('action', 'text', (column) =>
        column.notNull().check(sql`action in ('give', 'archive', 'restore')`),
      )
      .addColumn('reason', 'text', (column) => column.notNull())
      .addColumn('at', 'text', (column) => column.notNull())
      .execute()
  },
}
