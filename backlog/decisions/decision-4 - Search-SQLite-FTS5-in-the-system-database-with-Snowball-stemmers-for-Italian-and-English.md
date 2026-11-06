---
id: decision-4
title: >-
  Search: SQLite FTS5 in the system database, with Snowball stemmers for Italian
  and English
date: '2026-10-03 14:32'
status: superseded in part by decision-27 (point 5, indexed when stored)
---
## Context

G3 decision 4 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js) and
decision-3 (one embedded SQLite database, `better-sqlite3`). Analysed in depth at the owner's
request (2026-10-03): search is used every day and is costly to replace.

### What search must do

- Find titles, bodies and tags of the documents the member may read, nothing else, across
  collections and bound repositories (FR-F-01, FR-A-11).
- Ignore case and accents, and find word forms in Italian and English (FR-F-02, OQ-025).
- Rank by relevance, show a passage with the words highlighted (FR-F-03); filter by collection,
  tag, creator (FR-F-04).
- See a change within a few seconds (FR-F-05).
- Answer within 1 second for 95% of searches at the reference load, 10,000 documents, and at five
  times it with more resources (NFR-002, NFR-004).
- Be a library, not a search engine written for this project (owner, OQ-025).
- Not required: typo tolerance, and semantic or AI search (excluded by CON-004).

The legacy project rebuilt an in-memory index on every search and stemmed English only (LD-011).

### Findings (checked on 2026-10-03)

1. **Speed is not the issue at our size.** Published measurements of SQLite FTS5 with BM25 ranking
   show sub-millisecond queries up to about 100,000 documents, rising to about 0.45 s at 500,000;
   single-digit milliseconds are reported on millions of short records. Our reference is 10,000,
   and five times that is 50,000.
2. **Italian word forms are the issue.** FTS5's own stemmer (`porter`) is English only. A new
   tokenizer for FTS5 can only be registered in C: `better-sqlite3` cannot register one from
   JavaScript, so stemming inside SQLite means a native extension.
3. **The native extension for that (`fts5-snowball`) is not a safe dependency:** it started as a
   one-off experiment, is minimally maintained and ships no binaries; it would have to be compiled
   for every platform we deploy on.
4. **Most JavaScript Snowball packages on npm are abandoned** (last published about ten years
   ago). Two maintained sources exist: the Snowball project's own compiler has generated JavaScript
   since 2018 (Snowball 3.0 was released in May 2025), and `@orama/stemmers` (Apache 2.0, version
   3.1, about 5,000 weekly downloads) packages Snowball-derived stemmers for some 30 languages,
   Italian and English included, usable on their own. `node-stemmer` is maintained but is a native
   binding needing the C library, and does not list Italian.
5. **Permissions decide the shape.** Searching an index that lives apart from the permissions
   means filtering results afterwards, which needs over-fetching and can leak counts. An index in the
   same database as the permissions lets one query search and check access together.
6. **Trigram tokenizing** (built into FTS5) matches any three-letter substring, in any language,
   without stemming, at about 2.6 times the index size; but it does not understand word forms
   (FR-F-02) and ranks less well. It is a possible later addition for partial-word search, not a
   replacement.

### Options

| Option | For | Against |
|---|---|---|
| **A. SQLite FTS5 in the system database, text stemmed in the server with a maintained Snowball stemmer library** | No new service, no native code; the index sits with documents and permissions, so one query searches and checks access; persistent, updated per document; BM25 and the same backup as everything else | We write a small adapter: stem text before indexing and the words before searching, and place the highlighted passage on the original text |
| B. FTS5 with the `fts5-snowball` native extension | Stemming inside SQLite, no adapter | Unmaintained, compiled per platform (finding 3) |
| C. FlexSearch 0.8 with its SQLite persistent index | A search library with persistence | Its own tables: permissions filtered after the search (finding 5); Italian not among its documented language packs (English, German, French) |
| D. Orama with its persistence plugin | Pure TypeScript; Italian built in | The whole index lives in memory and is saved whole, doubling memory during a save (NFR-004) |
| E. A search server (Meilisearch, Typesense, OpenSearch) | Typo tolerance, many languages, rich features | A second service to run, secure and back up; its index is separate from permissions (finding 5); beyond one team on one server (ASM-002) |
| F. LanceDB full-text search (Tantivy) | A Lucene-class engine | Its Tantivy search is offered in its Python SDK only; a separate store |

## Decision

Accepted by the owner on 2026-10-03: **option A.**

1. The index is an **FTS5 table in the system database** (decision-3), reading its text from the
   documents' table (external content, so text is not stored twice), tokenised with `unicode61`
   and diacritics removed (case and accents, FR-F-02).
2. Every word is **stemmed twice, with the Italian and with the English Snowball stemmer**, into
   two indexed columns, and the search words the same way; a document matches if either language
   matches. No language detection is needed, and a document mixing both languages is found either
   way. The stemmers come from a maintained source: `@orama/stemmers`, or the JavaScript generated by
   the Snowball compiler; chosen at implementation, never an abandoned package (finding 4).
3. A search is **one query joining the index with the documents the member may read**, computed
   from the permissions in the same database (FR-A-11); collection, tag and creator filters are
   conditions of the same query (FR-F-04).
4. Results are ranked by **BM25** (FR-F-03), with the title weighted above the body; the passage is
   cut from the original text where words with the matched stems occur.
5. A document is **re-indexed when a version is recorded** (FR-D-02), outside the request path
   (decision-1), so that it is found within seconds (FR-F-05).
6. Search sits behind **one interface of the storage layer** (decision-3), so that the engine can
   be replaced if a measured NFR fails.

## Consequences

- No new service, no native code to build; the index is backed up with the database (NFR-031).
- The adapter (stemming twice and placing highlights) is the only search code we write: a few
  functions, tested by AC-F-02-1 and AC-F-03-1, with Italian and English word lists.
- NFR-002 and NFR-004 are measured early at 10,000 and 50,000 documents on the chosen Node release
  (see decision-3 on a reported SQLite slowdown on Node 24).
- Known limits, accepted: no typo tolerance (not required); stems for other languages are not
  indexed, though their words are still found exactly.
- **Semantic search and RAG** (owner, 2026-10-03): search stays lexical. Question answering over the
  documents (RAG) is done by agents through the MCP server with their own model (FR-G-07); the system
  holds no AI model (CON-004). Semantic or hybrid search (embeddings, for example `sqlite-vec` beside
  FTS5) may be added later behind the same interface, as a new decision that would first change
  CON-004 and choose between a local model and an external one (documents leaving the system).
- Fallbacks, in order, if a measured NFR fails: a trigram column for partial words; FlexSearch with
  its SQLite index; a search server.
- Not chosen: B (unmaintained native code), C (permissions after the search, Italian unconfirmed),
  D (whole index in memory), E (a second service), F (not in the Node SDK).

Sources (2026-10-03): FTS5 (sqlite.org/fts5.html); FTS5 speed (arxiv.org/pdf/2608.24060,
dev.to/soytuber/from-30-seconds-to-3-milliseconds-replacing-like-with-fts5-on-17m-patent-records-2bo7);
custom tokenizers and better-sqlite3 (github.com/WiseLibs/better-sqlite3/discussions/1258);
fts5-snowball (github.com/abiliojr/fts5-snowball); trigram trade-offs (issoh.co.jp/tech/details/9314/);
Snowball compiler and its JavaScript output (snowballstem.org, github.com/snowballstem/snowball-website/tree/main/js);
npm Snowball packages (npmjs.com/package/jsnowball, npmjs.com/package/snowball-stemmers,
github.com/amaccis/node-stemmer); @orama/stemmers (npmjs.com/package/@orama/stemmers); FlexSearch
encoders (raw.githubusercontent.com/nextapps-de/flexsearch/HEAD/doc/encoder.md); Orama persistence
(mintlify.com/oramasearch/orama/plugins/data-persistence); LanceDB full-text search
(lancedb.com/docs/search/full-text-search-tantivy).
