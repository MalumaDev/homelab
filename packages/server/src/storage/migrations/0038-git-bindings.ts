// Bindings to external repositories (FR-G-01 to FR-G-04, FR-G-17): a git collection, or one document's subtree,
// bound to a branch and a folder of a remote, with the credential it uses, each member's own first when
// `per_member`; the secret the git host calls with, sealed (decision-28 points 7 and 8); what the git mark shows of
// its last fetch, push, call and error. A git collection's folder in its own repository, `docs` until a binding
// names another.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const gitBindings: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('collections')
      .addColumn('git_folder', 'text', (column) => column.notNull().defaultTo('docs'))
      .execute()
    await db.schema
      .createTable('git_bindings')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      // The bound subtree's document; none for a whole collection.
      .addColumn('document_id', 'text', (column) =>
        column.references('documents.id').onDelete('cascade'),
      )
      .addColumn('address', 'text', (column) => column.notNull())
      .addColumn('branch', 'text', (column) => column.notNull())
      .addColumn('folder', 'text', (column) => column.notNull())
      // None once the credential is deleted: the binding stops (FR-G-18).
      .addColumn('credential_id', 'text', (column) =>
        column.references('git_credentials.id').onDelete('set null'),
      )
      .addColumn('per_member', 'integer', (column) =>
        column
          .notNull()
          .defaultTo(0)
          .check(sql`per_member in (0, 1)`),
      )
      .addColumn('hook_secret', 'text', (column) => column.notNull())
      .addColumn('created_by', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('fetched_at', 'text')
      .addColumn('pushed_at', 'text')
      .addColumn('called_at', 'text')
      .addColumn('error', 'text')
      .execute()
    await db.schema
      .createIndex('git_bindings_collection')
      .on('git_bindings')
      .columns(['collection_id', 'document_id'])
      .execute()
  },
}
