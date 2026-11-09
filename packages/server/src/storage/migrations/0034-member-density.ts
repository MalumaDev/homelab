// A member's layout, compact or comfortable; none means comfortable (FR-F-10).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const memberDensity: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('members').addColumn('density', 'text').execute()
  },
}
