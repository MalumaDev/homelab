// The language a member chose; none means the default, English (FR-G-13).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const memberLanguage: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('members').addColumn('language', 'text').execute()
  },
}
