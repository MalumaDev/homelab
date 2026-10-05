// The append-only audit (FR-D-07 to FR-D-10, data-model.md).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const audit: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('audit')
      .addColumn('id', 'integer', (column) => column.primaryKey().autoIncrement())
      .addColumn('at', 'text', (column) => column.notNull())
      .addColumn('actor_member', 'text', (column) => column.notNull())
      .addColumn('actor_agent', 'text')
      .addColumn('action', 'text', (column) => column.notNull())
      .addColumn('target_kind', 'text', (column) => column.notNull())
      .addColumn('target_id', 'text', (column) => column.notNull())
      .addColumn('outcome', 'text', (column) => column.notNull())
      .execute()
    // Nothing in the system changes or deletes an entry (FR-D-10, AC-D-10-1).
    await sql`create trigger audit_no_update before update on audit
      begin select raise(abort, 'the audit is append-only'); end`.execute(db)
    await sql`create trigger audit_no_delete before delete on audit
      begin select raise(abort, 'the audit is append-only'); end`.execute(db)
  },
}
