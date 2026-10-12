// Attachments (FR-C-10, FR-C-11, decision-22): each file's row, its bytes in the data directory under its
// identifier; which documents refer to it, by their text or a version, so that it lives while any does; and a
// document's cover, one of its raster images.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const attachments: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('attachments')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      // The document it was uploaded to; kept when that document goes, if another still refers to it.
      .addColumn('document_id', 'text', (column) =>
        column.references('documents.id').onDelete('set null'),
      )
      .addColumn('uploaded_by', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('name', 'text', (column) => column.notNull())
      // As found from its first bytes: an image shown, or a file downloaded.
      .addColumn('kind', 'text', (column) => column.notNull())
      .addColumn('type', 'text', (column) => column.notNull())
      .addColumn('size', 'integer', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createTable('attachment_refs')
      .addColumn('attachment_id', 'text', (column) =>
        column.notNull().references('attachments.id').onDelete('cascade'),
      )
      .addColumn('document_id', 'text', (column) =>
        column.notNull().references('documents.id').onDelete('cascade'),
      )
      .addPrimaryKeyConstraint('attachment_refs_key', ['attachment_id', 'document_id'])
      .execute()
    await db.schema
      .createIndex('attachment_refs_document')
      .on('attachment_refs')
      .column('document_id')
      .execute()
    await db.schema.alterTable('documents').addColumn('cover', 'text').execute()
  },
}
