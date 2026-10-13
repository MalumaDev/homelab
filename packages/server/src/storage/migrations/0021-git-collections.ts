// Git collections (FR-B-02, decision-25 point 2): the last commit the system made in a collection's repository,
// against which a change made outside is found.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const gitCollections: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('collections').addColumn('git_head', 'text').execute()
  },
}
