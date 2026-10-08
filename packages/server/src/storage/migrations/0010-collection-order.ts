// Each member's own order of the collections in their sidebar (FR-B-22); a collection with no row comes
// after those with one.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const collectionOrder: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('collection_order')
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('position', 'integer', (column) => column.notNull())
      .addPrimaryKeyConstraint('collection_order_key', ['member_id', 'collection_id'])
      .execute()
  },
}
