// Who the owner of a personal collection invited, and who left (FR-A-19; data-model.md).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const invitations: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('invitations')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('right', 'text', (column) =>
        column.notNull().check(sql`"right" in ('read', 'edit')`),
      )
      // A member or a group, never every member at once (AC-A-19-4).
      .addColumn('subject_kind', 'text', (column) =>
        column.notNull().check(sql`subject_kind in ('member', 'group')`),
      )
      .addColumn('subject', 'text', (column) => column.notNull())
      // A member's invitation gives access once accepted; a group's at once.
      .addColumn('accepted_at', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('invitations_unique')
      .on('invitations')
      .columns(['collection_id', 'subject_kind', 'subject'])
      .unique()
      .execute()
    // A member who left a collection they were given no longer sees it through that invitation.
    await db.schema
      .createTable('invitation_leaves')
      .addColumn('invitation_id', 'text', (column) =>
        column.notNull().references('invitations.id').onDelete('cascade'),
      )
      .addColumn('member_id', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('at', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint('invitation_leaves_pk', ['invitation_id', 'member_id'])
      .execute()
  },
}
