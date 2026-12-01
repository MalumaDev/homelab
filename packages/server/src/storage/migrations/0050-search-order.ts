// Search read from indexes rather than the documents' rows, which carry their bodies (S10 step 1, NFR-002 and
// NFR-004 measured): the filters on each match, the latest changed first, and the titles compared with part of
// one (FR-F-08).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const searchOrder: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createIndex('documents_search')
      .on('documents')
      .columns(['id', 'collection_id', 'template', 'created_by', 'updated_at', 'title'])
      .execute()
    await db.schema.createIndex('documents_updated').on('documents').column('updated_at').execute()
    await db.schema
      .createIndex('documents_titles')
      .on('documents')
      .columns(['title', 'id'])
      .execute()
  },
}
