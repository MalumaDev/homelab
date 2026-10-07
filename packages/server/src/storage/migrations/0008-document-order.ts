// The order of a parent's children, kept for every member (FR-B-06); existing documents keep the
// order they were created in.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const documentOrder: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('documents')
      .addColumn('position', 'integer', (column) => column.notNull().defaultTo(0))
      .execute()
    await sql`
      update documents set position = (
        select count(*) from documents as earlier
        where earlier.collection_id = documents.collection_id
          and earlier.parent_id is documents.parent_id
          and (earlier.created_at < documents.created_at
            or (earlier.created_at = documents.created_at and earlier.id < documents.id))
      )`.execute(db)
    await db.schema
      .createIndex('documents_children')
      .on('documents')
      .columns(['collection_id', 'parent_id', 'position'])
      .execute()
  },
}
