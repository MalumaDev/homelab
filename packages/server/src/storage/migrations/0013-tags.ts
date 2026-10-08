// Tags on documents (FR-B-10): each tag once, with its colour, one of the eight hues; a document's tags.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const tags: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('tags')
      .addColumn('name', 'text', (column) => column.primaryKey().notNull())
      .addColumn('hue', 'text', (column) =>
        column
          .notNull()
          .check(
            sql`hue in ('gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple')`,
          ),
      )
      .execute()
    await db.schema
      .createTable('document_tags')
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addColumn('tag', 'text', (column) => column.notNull().references('tags.name'))
      .addPrimaryKeyConstraint('document_tags_key', ['document_id', 'tag'])
      .execute()
    await db.schema.createIndex('document_tags_tag').on('document_tags').column('tag').execute()
  },
}
