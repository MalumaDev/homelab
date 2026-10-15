// Comments beside their document (FR-E-01 to FR-E-04, FR-E-16; decision-26): threads, each on a passage (two Yjs
// relative positions the browser makes, and the words it was made on) or on the whole document, resolved or not;
// their comments, a deleted one with replies kept without its text; reactions from a fixed set. Gone with their
// document.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const comments: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('comment_threads')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('passage_start', 'text')
      .addColumn('passage_end', 'text')
      .addColumn('quote', 'text')
      .addColumn('resolved_by', 'text', (column) =>
        column.references('members.id').onDelete('set null'),
      )
      .addColumn('resolved_at', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('comment_threads_document')
      .on('comment_threads')
      .column('document_id')
      .execute()
    await db.schema
      .createTable('comments')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('thread_id', 'text', (column) =>
        column.notNull().references('comment_threads.id').onDelete('cascade'),
      )
      .addColumn('author_member', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      // Nothing once deleted with replies kept (FR-E-03).
      .addColumn('text', 'text')
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema.createIndex('comments_thread').on('comments').column('thread_id').execute()
    await db.schema
      .createTable('comment_reactions')
      .addColumn('comment_id', 'text', (column) =>
        column.notNull().references('comments.id').onDelete('cascade'),
      )
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('kind', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint('comment_reactions_key', ['comment_id', 'member_id', 'kind'])
      .execute()
  },
}
