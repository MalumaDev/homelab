// A collection's description (FR-B-19): the editor's JSON, as a document's content is kept (FR-C-02); none
// until its administrators write one.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const collectionDescriptions: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('collections').addColumn('description', 'text').execute()
  },
}
