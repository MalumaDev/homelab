// A document's and a collection's icon (FR-B-20), kept as its contract's JSON; none means the default
// (a page, a folder for a document with children).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const icons: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('documents').addColumn('icon', 'text').execute()
    await db.schema.alterTable('collections').addColumn('icon', 'text').execute()
  },
}
