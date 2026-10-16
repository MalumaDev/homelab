// A member's notifications and subscriptions (FR-E-06 to FR-E-11), and the groups each member last signed in with,
// kept on the member: a session holding them ends when they sign out, and a group's mention must still reach them
// (FR-E-06). Gone with their member or their document.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const notifications: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('members')
      .addColumn('groups', 'text', (column) => column.notNull().defaultTo('[]'))
      .execute()
    await sql`update members set groups = coalesce((select sessions.groups from sessions
      where sessions.member_id = members.id order by sessions.created_at desc limit 1), '[]')`.execute(
      db,
    )
    await db.schema
      .createTable('notifications')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('kind', 'text', (column) => column.notNull())
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      // The title when it was sent (FR-E-08).
      .addColumn('title', 'text', (column) => column.notNull())
      .addColumn('actor_member', 'text', (column) =>
        column.references('members.id').onDelete('set null'),
      )
      .addColumn('text', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('read_at', 'text')
      .execute()
    await db.schema
      .createIndex('notifications_member')
      .on('notifications')
      .columns(['member_id', 'created_at'])
      .execute()
    await db.schema
      .createTable('subscriptions')
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint('subscriptions_key', ['member_id', 'document_id'])
      .execute()
  },
}
