---
id: decision-4
title: >-
  Search: SQLite FTS5 in the system database, with Snowball stemmers for Italian
  and English
date: '2026-10-03 14:32'
status: proposed
---
## Context

G3 decision 4 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js) and
decision-3 (one embedded SQLite database, `better-sqlite3`). Search must:

- find titles, bodies and tags of the documents the member may read, nothing else, across
  collections and bound repositories (FR-F-01, FR-A-11);
- ignore case and accents, and find word forms in Italian and English (FR-F-02, OQ-025);
- rank by relevance and show a passage with the words highlighted (FR-F-03); filter by collection,
  tag, creator (FR-F-04);
- see a change within a few seconds (FR-F-05); answer within 1 second for 95% of searches at the
  reference load, 10,000 documents, and grow fivefold with more resources (NFR-002, NFR-004);
- be a library, not a search engine written for this project (owner, OQ-025).

The legacy project rebuilt an in-memory index on every search and stemmed English only (LD-011,
`legacy:server/search.ts:127`).

Options, checked on 2026-10-03:

| Option | For | Against |
|---|---|---|
| SQLite FTS5 in the system database, words reduced to their stem by a Snowball stemmer library before indexing | FTS5 is built into `better-sqlite3`; the index lives in the same database as the documents and permissions, so one query can search and check access; persistent and updated per document; BM25 ranking and snippets built in; nothing new to run or back up | FTS5 has no Italian stemmer of its own: words are stemmed in the server with a Snowball library before they are indexed and searched, and the highlighted passage is placed on the original text by the same stems; a small adapter we write and test |
| SQLite FTS5 with the `fts5-snowball` native extension | Stemming inside SQLite, no adapter | Started as a one-off experiment, minimally maintained, no prebuilt binaries: it must be compiled for every platform |
| FlexSearch 0.8, with its SQLite persistent index | A search library with persistence and language encoders | Its own tables beside ours: permissions must be filtered after the search, which needs over-fetching; Italian support not confirmed in its documentation |
| Orama, with its persistence plugin | Pure TypeScript, Italian stemming among 30 languages | The index lives in memory and is saved whole: memory doubles during a save, which works against growth (NFR-004) |
| A search server (Meilisearch, Typesense, OpenSearch) | Full-featured | A second service to run and back up, beyond what one team on one server needs (ASM-002) |

Stemmers: the Snowball project publishes its stemmers compiled to JavaScript; npm packages built
from them cover Italian and English among about seventeen languages.

## Decision

Proposed:

1. The search index is an **FTS5 table in the system database** (decision-3), with columns for the
   title, body and tags, tokenised with `unicode61` and diacritics removed (case and accents,
   FR-F-02).
2. Text is **stemmed with the Snowball stemmers for Italian and English** before it is indexed, and
   the search words the same way, so that word forms match (FR-F-02). The stemmer package is chosen
   at implementation among those generated from the Snowball project; the adapter that applies it is
   the only search code we write, with tests from AC-F-02-1.
3. A search is **one query that joins the index with the member's readable documents**, computed
   from the permissions in the same database (FR-A-11, FR-F-01); filters on collection, tag and
   creator are conditions of the same query (FR-F-04).
4. Results are ranked by FTS5's BM25 (FR-F-03); the passage is cut from the original text where
   the matched stems occur.
5. A document is **re-indexed when a version is recorded** (FR-D-02), outside the request path
   (decision-1), so it is found within seconds (FR-F-05).

## Consequences

- No new service and no native extension to build; the index is backed up with the database
  (NFR-031).
- The adapter (stemming and placing highlights) is ours to keep correct; AC-F-02-1 and AC-F-03-1 test
  it.
- NFR-002 is measured at the reference load early, with the Node release chosen (see decision-3 on a
  reported SQLite slowdown on Node 24).
- If a measured NFR fails, FlexSearch with its SQLite index is the first alternative to try.
- Not chosen: `fts5-snowball` (unmaintained, built per platform), Orama (whole index in memory),
  FlexSearch for now (permissions filtered after the search), a search server (a second service).

Sources (2026-10-03): better-sqlite3 includes FTS5 (generalistprogrammer.com/tutorials/better-sqlite3-npm-package-guide);
SQLite FTS5 (sqlite.org/fts5.html); fts5-snowball (github.com/abiliojr/fts5-snowball,
lists.tartarus.org/pipermail/snowball-discuss/2021-May/001717.html); FlexSearch 0.8 persistent indexes
(bestofjs.org/projects/flexsearch, tessl.io/registry/tessl/npm-flexsearch/0.8.0/files/docs/persistent-storage.md);
Orama persistence (docs.orama.com/open-source/plugins/plugin-data-persistence,
mintlify.com/oramasearch/orama/plugins/data-persistence); Snowball stemmers in JavaScript
(npmjs.com/package/snowball-stem, snowballstem.org).
