// Public share links (FR-A-15 to FR-A-18): one live link per document; a revoked one is kept with its date,
// so its address keeps saying the share no longer exists. A deleted document takes its links with it
// (FR-A-17, FR-B-08).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const shares: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('shares')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('token', 'text', (column) => column.notNull().unique())
      .addColumn('created_by', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('views', 'integer', (column) => column.notNull().defaultTo(0))
      .addColumn('revoked_at', 'text')
      .execute()
    await sql`create unique index shares_live on shares (document_id) where revoked_at is null`.execute(
      db,
    )
  },
}
