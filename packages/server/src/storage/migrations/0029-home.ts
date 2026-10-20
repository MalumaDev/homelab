// A member's pins and the documents they viewed most recently (FR-E-12, FR-E-13): the 50 newest views kept per
// member, so that 30 remain once those they may no longer read are left out. Gone with their member or document.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const home: Migration = {
  up: async (db: Kysely<unknown>) => {
    for (const table of ['pins', 'recent_views'])
      await db.schema
        .createTable(table)
        .addColumn('member_id', 'text', (column) =>
          column.notNull().references('members.id').onDelete('cascade'),
        )
        .addColumn('document_id', 'text', (column) =>
          column.notNull().references('documents.id').onDelete('cascade'),
        )
        .addColumn('at', 'text', (column) => column.notNull())
        .addPrimaryKeyConstraint(`${table}_key`, ['member_id', 'document_id'])
        .execute()
  },
}
