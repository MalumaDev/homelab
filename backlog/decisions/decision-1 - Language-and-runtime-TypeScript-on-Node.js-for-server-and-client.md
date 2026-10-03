---
id: decision-1
title: 'Language and runtime: TypeScript on Node.js for server and client'
date: '2026-10-03 12:36'
status: accepted
---
## Context

The first G3 decision: every other choice (real-time engine, search library, OIDC library, MCP
server, frontend) depends on the language. The browser client is written for the browser whatever
the server uses, so the question is mainly the server.

What weighs on it:

- Real-time editing everywhere, offline editing and agents editing the same documents (FR-C-03,
  FR-C-07, FR-C-08, FR-G-07, OQ-019). This needs the same merge engine (a CRDT) in the browser and on
  the server. Yjs is the production default (largest ecosystem; Automerge and Loro are the
  alternatives, Loro faster but younger); the legacy project used it (LD-007).
- **The server must turn a live document into markdown and back with the editor's own schema**: to
  store it in git (FR-C-02), to index it for search (FR-F-01), and to merge an agent's markdown into a
  document being typed in (FR-G-07, FR-C-03). The rich-text editors that work with Yjs
  (ProseMirror, and Tiptap on top of it) are JavaScript; running the same schema on the server is
  what keeps the server from diverging from the editor. The legacy project did exactly this
  (`legacy:server/yjs-markdown.ts`). In another language the schema would be written twice.
- The MCP server must read and write through the same rules as the rest (FR-G-07, FR-G-14). Official
  MCP SDKs exist for TypeScript, Python, Go and C# (tier 1), Rust and Java (tier 2): this does not
  decide the language.
- A standards-compliant OIDC client library exists in every candidate language (CON-006).
- Search with Italian word forms (FR-F-02, OQ-025): libraries exist for every candidate (Node: SQLite
  FTS5 with a Snowball extension, Orama; Go: Bleve; Rust: Tantivy).
- A git-only deployment runs without a database server (FR-B-02).
- KP-001 to KP-004: the legacy problems were structure and tests, not the language.

Candidates (checked online on 2026-10-03; sources below):

| Server | For | Against |
|---|---|---|
| TypeScript on Node.js | One language with the client; the editor schema, Yjs and its server run natively; long-term-support releases | Single-threaded: heavy work (indexing, git, exports) must be kept off the request path |
| TypeScript on Bun or Deno | Same language; faster start and tooling (Bun) | No formal long-term support for Bun; long-running stability less proven than Node; nothing here needs their speed |
| Go | One binary, good concurrency; pure-Go Yjs ports exist (binary-compatible, young); Bleve; tier-1 MCP SDK | The editor schema and markdown conversion would be written a second time in Go, and must never drift from the browser's |
| Rust | Performance; Yrs (Yjs-compatible) and Tantivy are mature | Same schema duplication as Go; slower to write; smaller pool of contributors |

## Decision

Accepted by the owner on 2026-10-03: TypeScript, in strict mode, for the server on Node.js (the current long-term-support
release) and for the browser client. One language, one editor schema and one set of shared types
from the server to the client and the MCP server.

## Consequences

- The real-time engine, the editor, the MCP SDK and the OIDC client are chosen among native
  libraries (decisions 2, 5, 6, 7).
- Search uses a library available to Node with an Italian analyser (FR-F-02); the candidates noted
  under OQ-025 that fit are SQLite FTS5 with a Snowball extension and Orama (decision 4).
- CPU-heavy work (search indexing, git operations, exports) runs outside the request path, so that
  NFR-001 and NFR-002 hold at the reference load.
- `docs/engineering/frontend.md` §8 can name TypeScript once this decision is accepted.
- Not chosen: Bun and Deno (support history), Go and Rust (the editor schema twice). Reconsider only
  if a measured NFR cannot be met on Node.

Sources: Yjs, Automerge and Loro compared (pkgpulse.com, 2026); official MCP SDK tiers
(modelcontextprotocol.io/docs/sdk); pure-Go Yjs port (pkg.go.dev/github.com/reearth/ygo); Yrs and
y-sync (docs.rs/crate/y-sync); server-side markdown with the editor's schema (tiptap.dev/guide/output);
Node, Bun and Deno in 2026 (alexcloudstar.com/blog/bun-compatibility-2026-npm-nodejs-nextjs).
