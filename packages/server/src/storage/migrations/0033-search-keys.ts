// The search index made fast to rewrite and to read (NFR-002, measured): each document gets a key of its own,
// the number of its row in the index, so that a document's old row is found by that number rather than by
// reading the whole index; and the index keeps each document's text as read, so that a search shows a passage
// without reading the document's content again. Every document is indexed again.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const searchKeys: Migration = {
  up: async (db: Kysely<unknown>) => {
    await sql`drop table search_index`.execute(db)
    await sql`create virtual table search_index using fts5(
      document_id unindexed, text unindexed, title_it, title_en, text_it, text_en, tags_it, tags_en,
      tokenize = 'unicode61 remove_diacritics 2'
    )`.execute(db)
    await sql`create table search_keys (
      key integer primary key, document_id text not null unique
    )`.execute(db)
    await sql`drop trigger search_document_removed`.execute(db)
    await sql`create trigger search_document_removed after delete on documents begin
      delete from search_index where rowid = (select key from search_keys where document_id = old.id);
      delete from search_keys where document_id = old.id;
      delete from search_pending where document_id = old.id; end`.execute(db)
    await sql`insert or ignore into search_pending (document_id) select id from documents`.execute(
      db,
    )
  },
}
