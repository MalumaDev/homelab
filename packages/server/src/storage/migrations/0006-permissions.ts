// Who may read, edit or administer: a collection's roles and a document's own narrowing (FR-A-07 to
// FR-A-09; data-model.md). One row per grant; a document's grants only narrow its parent's.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const permissions: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('permissions')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('collection_id', 'text', (column) =>
        column.notNull().references('collections.id').onDelete('cascade'),
      )
      // None for the collection's own roles.
      .addColumn('document_id', 'text', (column) =>
        column.references('documents.id').onDelete('cascade'),
      )
      .addColumn('right', 'text', (column) =>
        column.notNull().check(sql`"right" in ('read', 'edit', 'admin')`),
      )
      .addColumn('subject_kind', 'text', (column) =>
        column.notNull().check(sql`subject_kind in ('everyone', 'group', 'member')`),
      )
      // The group's name or the member's id; none for every member.
      .addColumn('subject', 'text')
      // Administering is a role of the collection, never of one document (FR-A-07).
      .addCheckConstraint('admin_on_collection', sql`"right" <> 'admin' or document_id is null`)
      .addCheckConstraint('subject_named', sql`(subject_kind = 'everyone') = (subject is null)`)
      .execute()
    await db.schema
      .createIndex('permissions_unique')
      .on('permissions')
      .columns([
        sql.ref('collection_id'),
        sql`coalesce(document_id, '')`,
        sql.ref('right'),
        sql.ref('subject_kind'),
        sql`coalesce(subject, '')`,
      ])
      .unique()
      .execute()
    await db.schema
      .createIndex('permissions_document')
      .on('permissions')
      .column('document_id')
      .execute()
  },
}
