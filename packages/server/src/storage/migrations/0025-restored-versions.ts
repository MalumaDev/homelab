// A restore remembered (FR-D-05): the version a restored version came from, shown in the history.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const restoredVersions: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('versions')
      .addColumn('restored_from', 'text', (column) => column.references('versions.id'))
      .execute()
  },
}
