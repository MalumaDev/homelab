// Templates (FR-B-11, FR-B-12; S3a step 9, the owner's choice of 2026-10-13): a template is a document of its
// collection marked so, edited like any other, kept out of the tree, the status lists and the export.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const templates: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('documents')
      .addColumn('template', 'integer', (column) => column.notNull().defaultTo(sql`0`))
      .execute()
  },
}
