// A personal collection made shared (FR-B-21): its owner's requests, each answered once, approved or declined with
// a reason; the setting that turns the approval off (on by default); and notifications about a collection as well
// as a document, which SQLite can only give by making the table again, its rows kept.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const sharingRequests: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('settings')
      .addColumn('sharing_approval', 'integer', (column) => column.notNull().defaultTo(1))
      .execute()
    await db.schema
      .createTable('sharing_requests')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('answered_at', 'text')
      .addColumn('answered_by', 'text', (column) =>
        column.references('members.id').onDelete('set null'),
      )
      .addColumn('approved', 'integer')
      .addColumn('reason', 'text')
      .execute()
    await db.schema
      .createTable('notifications_next')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('kind', 'text', (column) => column.notNull())
      // One of the two: what the notification is about.
      .addColumn('document_id', 'text', (column) =>
        column.references('documents.id').onDelete('cascade'),
      )
      .addColumn('collection_id', 'text', (column) =>
        column.references('collections.id').onDelete('cascade'),
      )
      .addColumn('title', 'text', (column) => column.notNull())
      .addColumn('actor_member', 'text', (column) =>
        column.references('members.id').onDelete('set null'),
      )
      .addColumn('text', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('read_at', 'text')
      .execute()
    await sql`insert into notifications_next
      (id, member_id, kind, document_id, collection_id, title, actor_member, text, created_at, read_at)
      select id, member_id, kind, document_id, null, title, actor_member, text, created_at, read_at
      from notifications order by rowid`.execute(db)
    await db.schema.dropTable('notifications').execute()
    await sql`alter table notifications_next rename to notifications`.execute(db)
    await db.schema
      .createIndex('notifications_member')
      .on('notifications')
      .columns(['member_id', 'created_at'])
      .execute()
  },
}
