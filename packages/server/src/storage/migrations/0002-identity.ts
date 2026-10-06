// Members, their sessions and sign-ins in progress (decision-5, FR-A-01 to FR-A-05).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const identity: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('members')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('subject', 'text', (column) => column.notNull().unique())
      .addColumn('display_name', 'text', (column) => column.notNull())
      .addColumn('email', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('last_sign_in_at', 'text', (column) => column.notNull())
      .execute()
    // The cookie holds a random token; only its SHA-256 is stored (NFR-014).
    await db.schema
      .createTable('sessions')
      .addColumn('token_hash', 'text', (column) => column.primaryKey().notNull())
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('groups', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('expires_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createTable('sign_ins')
      .addColumn('state', 'text', (column) => column.primaryKey().notNull())
      .addColumn('code_verifier', 'text', (column) => column.notNull())
      .addColumn('nonce', 'text', (column) => column.notNull())
      .addColumn('return_to', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await sql`create index sessions_member on sessions (member_id)`.execute(db)
  },
}
