---
id: decision-1
title: 'Language and runtime: TypeScript on Node.js for server and client'
date: '2026-10-03 12:36'
status: proposed
---
## Context

The first G3 decision: every other choice (real-time engine, search library, OIDC library, MCP
server, frontend) depends on the language. The browser client is written for the browser whatever
the server uses, so the question is mainly the server.

What weighs on it:

- Real-time editing everywhere, offline editing and agents editing the same documents (FR-C-03,
  FR-C-07, FR-C-08, FR-G-07, OQ-019). This needs the same merge engine (a CRDT) in the browser and on
  the server; the most used open-source one, Yjs, is JavaScript, and the legacy project already used
  it with its server (LD-007, `legacy:package.json`).
- The MCP server must read and write through the same rules as the rest (FR-G-07, FR-G-14); an
  official TypeScript SDK exists, and the legacy project used it (LD-016).
- A standards-compliant OIDC client library is available (CON-006); the legacy project used one
  (LD-002).
- Search with Italian word forms (FR-F-02, OQ-025): libraries exist for every candidate language;
  for Node, SQLite FTS5 with a Snowball stemmer extension, or Orama.
- A git-only deployment runs without a database server (FR-B-02).
- KP-001 to KP-004: the legacy problems were structure and tests, not the language.

Candidates:

| Server | For | Against |
|---|---|---|
| TypeScript on Node.js | One language with the client; the CRDT, MCP SDK and OIDC client are native; known from the legacy project | Single-threaded: heavy work (indexing, git) must be kept off the request path |
| Go | Simple deployment (one binary), good concurrency; Bleve for search | The CRDT runs in the browser in JavaScript and would need a port or bindings on the server; two languages |
| Rust | Performance; Tantivy for search; a Rust CRDT (Yrs) compatible with Yjs | Two languages; slower to write; smaller pool of contributors |

## Decision

Proposed: TypeScript, in strict mode, for the server on Node.js (the current long-term-support
release) and for the browser client. One language and one set of shared types from the server to the
client and the MCP server.

## Consequences

- The real-time engine, the MCP SDK and the OIDC client can be chosen among native libraries
  (next decisions).
- Search uses a library available to Node with an Italian analyser (FR-F-02); the candidates noted
  under OQ-025 that fit are SQLite FTS5 with a Snowball extension and Orama.
- CPU-heavy work (search indexing, git operations, exports) runs outside the request path, so that
  NFR-001 and NFR-002 hold at the reference load.
- The guides in `docs/engineering/` and `docs/engineering/frontend.md` §8 can name TypeScript once
  this decision is accepted.
- Not chosen: Go and Rust; reconsider only if a measured NFR cannot be met on Node.
