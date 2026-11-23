// A database collection's subtree bound (FR-G-01; S9a step 5b): the documents under the bound one live in a repository
// of the binding's own, so the binding keeps what a git collection keeps on its row: the last commit the system knows
// (`git_head`) and the folder its files are laid out in now (`git_folder`), which a change of the binding's folder
// moves. Both empty for a whole collection's binding.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const subtreeBindings: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('git_bindings').addColumn('git_head', 'text').execute()
    await db.schema.alterTable('git_bindings').addColumn('git_folder', 'text').execute()
  },
}
