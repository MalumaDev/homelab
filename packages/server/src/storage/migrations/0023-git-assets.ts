// A git collection's attachments by their files (data-model.md, `attachments`; decision-25 point 7): the path
// each has in its collection's repository, under `docs/assets/`, from the first commit that wrote it.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const gitAssets: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('attachments').addColumn('git_path', 'text').execute()
  },
}
