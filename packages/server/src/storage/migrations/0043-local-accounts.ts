// A member's local account (FR-A-21 to FR-A-24): its username, unique whatever its case, its password as an Argon2id
// PHC string (decision-29), whether it must be changed, whether it is disabled, and the wrong passwords in a row with
// the pause they led to. Its display name and groups are the member's own (`members`).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const localAccounts: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('local_accounts')
      .addColumn('member_id', 'text', (column) =>
        column.primaryKey().notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('username', 'text', (column) => column.notNull().unique())
      .addColumn('password_hash', 'text', (column) => column.notNull())
      .addColumn('must_change', 'integer', (column) => column.notNull().defaultTo(0))
      .addColumn('disabled_at', 'text')
      .addColumn('failures', 'integer', (column) => column.notNull().defaultTo(0))
      .addColumn('paused_until', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
  },
}
