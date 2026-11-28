// Where a collection made in the desktop app's local mode went, once moved onto a server (FR-G-27): its address
// there; the local collection is archived, read-only, and links to it.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const collectionMoved: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('collections').addColumn('moved_to', 'text').execute()
  },
}
