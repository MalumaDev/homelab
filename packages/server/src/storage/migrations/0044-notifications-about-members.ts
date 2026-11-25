// A notification about a member, such as a local account paused after wrong passwords (FR-A-24): the member it is
// about, deleted with them.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const notificationsAboutMembers: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('notifications')
      .addColumn('about_member', 'text', (column) =>
        column.references('members.id').onDelete('cascade'),
      )
      .execute()
  },
}
