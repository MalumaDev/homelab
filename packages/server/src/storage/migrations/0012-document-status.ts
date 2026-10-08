// A document's lifecycle (FR-B-07 to FR-B-09): archived or in the trash, set on the document moved there
// only; its children follow it by being under it, and come back with it.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const documentStatus: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('documents')
      .addColumn('status', 'text', (column) =>
        column
          .notNull()
          .defaultTo('active')
          .check(sql`status in ('active', 'archived', 'trashed')`),
      )
      .execute()
    await db.schema.alterTable('documents').addColumn('status_changed_at', 'text').execute()
  },
}
