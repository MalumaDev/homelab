// The light or dark interface a member chose; none means their device's setting (FR-F-12).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const memberTheme: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('members').addColumn('theme', 'text').execute()
  },
}
