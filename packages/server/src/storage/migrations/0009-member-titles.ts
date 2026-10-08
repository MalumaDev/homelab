// How a member's tree shows long titles; none means cut (FR-F-11).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const memberTitles: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('members').addColumn('titles', 'text').execute()
  },
}
