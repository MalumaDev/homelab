// The search index (decision-4, decision-27): an FTS5 table holding each document's title, text and tags stemmed
// in Italian and in English. Triggers mark a document to index whenever its title, content or tags change, on
// every path that writes them; the indexer takes the marks outside the request. Every document is marked once
// here, so that those written before are indexed as the server starts.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const searchIndex: Migration = {
  up: async (db: Kysely<unknown>) => {
    await sql`create virtual table search_index using fts5(
      document_id unindexed, title_it, title_en, text_it, text_en, tags_it, tags_en,
      tokenize = 'unicode61 remove_diacritics 2'
    )`.execute(db)
    await db.schema
      .createTable('search_pending')
      .addColumn('document_id', 'text', (column) => column.primaryKey().notNull())
      .execute()
    await sql`create trigger search_document_added after insert on documents begin
      insert or ignore into search_pending (document_id) values (new.id); end`.execute(db)
    await sql`create trigger search_document_changed after update of title, content, body on documents begin
      insert or ignore into search_pending (document_id) values (new.id); end`.execute(db)
    await sql`create trigger search_document_removed after delete on documents begin
      delete from search_index where document_id = old.id;
      delete from search_pending where document_id = old.id; end`.execute(db)
    await sql`create trigger search_tag_added after insert on document_tags begin
      insert or ignore into search_pending (document_id) values (new.document_id); end`.execute(db)
    await sql`create trigger search_tag_removed after delete on document_tags begin
      insert or ignore into search_pending (document_id) values (old.document_id); end`.execute(db)
    await sql`insert into search_pending (document_id) select id from documents`.execute(db)
  },
}
