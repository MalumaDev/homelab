// An administrator's emergency access to a personal collection (FR-A-20): who, why, from when and until when, the end
// moved to then when ended early. The audit's `emergency.start` names the row, so the audit shows the reason
// (AC-A-20-2).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const emergencyAccess: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('emergency_access')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('reason', 'text', (column) => column.notNull())
      .addColumn('started_at', 'text', (column) => column.notNull())
      .addColumn('ends_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('emergency_access_member')
      .on('emergency_access')
      .columns(['member_id', 'ends_at'])
      .execute()
  },
}
