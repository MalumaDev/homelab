// A git collection's documents by their files (data-model.md, `documents`; decision-25): the path each has in
// its collection's repository as last committed, none for a document in the trash or of another storage.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const gitPaths: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('documents').addColumn('git_path', 'text').execute()
  },
}
