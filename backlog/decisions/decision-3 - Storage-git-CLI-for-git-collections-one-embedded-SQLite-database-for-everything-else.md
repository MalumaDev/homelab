---
id: decision-3
title: >-
  Storage: git CLI for git collections, one embedded SQLite database for
  everything else
date: '2026-10-03 13:56'
status: accepted
---
## Context

G3 decision 3 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js) and
decision-2 (Yjs, Hocuspocus, y-indexeddb). It decides where every piece of data lives.

What must be stored:

- documents of **git collections**, as plain markdown files with commits per version, pushed to
  and pulled from bound repositories over HTTPS or SSH with approved hosts (FR-B-01, FR-C-02,
  FR-D-01, FR-G-01 to FR-G-05);
- documents of **database collections**, with their versions (FR-B-01, FR-D-01);
- the live **Yjs state** of each document (decision-2);
- comments, notifications, subscriptions, pins, recent views, templates, share links, MCP tokens,
  access requests, settings, collections and bindings (areas A, B, E, G);
- the **audit**, which nothing may change or delete (FR-D-10);
- **attachments** up to 10 MB, served only after a permission check (FR-C-10, FR-C-11);
- the **search index** (decision 4).

Constraints: one deployment per team on one server, growing by more resources (ASM-002, NFR-004);
a git-only deployment runs "without a database for content" (FR-B-02); a confirmed change survives a
crash (NFR-030); everything is backed up and restored within an hour (NFR-031). The legacy project
used git, PostgreSQL for database collections, and some fifteen JSON files for the rest (LD-006,
LD-010), which only works at small scale (CON-008).

Database, checked on 2026-10-03:

| Option | For | Against |
|---|---|---|
| SQLite, one file, write-ahead log (WAL) | No server to run: works in a git-only deployment; one file to back up; readers never block the writer; reported sound for web applications well beyond our load (under a thousand concurrent users, under 100 GB); Hocuspocus has a SQLite persistence extension; extensions can be loaded (needed by decision 4 for an Italian stemmer) | One writer at a time: fine for 20 members and 5 agents, but not for several servers sharing one database; the write-ahead log must be checkpointed and watched |
| PostgreSQL | Many writers; several servers; the legacy project's choice | A second service to run, back up and upgrade; FR-B-02 then needs a second storage path for git-only deployments anyway |
| JSON files (legacy) | Nothing to install | No transactions, no queries, does not grow (LD-010, CON-008) |

SQLite driver for Node: `better-sqlite3` is mature, supports extensions, and Hocuspocus 4 uses it.
Node's own `node:sqlite` reached release-candidate status in Node 24. A slowdown of SQLite reads on
Node 24 compared with Node 20 has been reported for native modules; it must be measured against
NFR-001 and NFR-002 rather than assumed.

Git, checked on 2026-10-03:

| Option | For | Against |
|---|---|---|
| The git command-line tool, called from one module | Full git, including SSH with strict host-key checking (FR-G-05); what the legacy project did | A git binary must be installed; each call is a process |
| isomorphic-git (pure JavaScript) | No native dependency; testable in memory | No SSH support, so FR-G-04 and FR-G-05 cannot be met |

## Decision

Accepted by the owner on 2026-10-03, with permissions kept out of the repository (see Consequences):

1. **Git collections** live in git repositories on disk, managed with the git command-line tool
   through one module of the server; every version is a commit authored by the member or the agent
   (FR-D-01, FR-G-02).
2. **One SQLite database file**, in WAL mode, opened with `better-sqlite3`, holds everything else:
   the documents and versions of database collections, the Yjs state (through Hocuspocus's
   persistence hooks), comments, notifications, subscriptions, pins, recent views, templates, share
   links, hashed tokens, access requests, settings, collections and bindings. "Database storage" for
   a collection means this database.
3. The **audit** is a table of the same database that triggers make append-only: any update or
   delete is aborted (FR-D-10).
4. **Attachments** are files in the data directory, named by random identifiers and served only
   through the server's permission check (FR-C-11).
5. Everything lives under **one data directory** (the SQLite file, the git repositories, the
   attachments, the encryption key for credentials), which is the unit of backup (NFR-031, decision 8).
6. All data access goes through one storage layer per kind of data, so that another database
   (PostgreSQL) can be added if a measured NFR ever needs several servers. Not before.

## Consequences

- **FR-B-02 reworded by the owner (2026-10-03, AGENTS.md §8):** a git collection's content
  (documents, identifiers, tree, order, tags, status, history) lives entirely in its repository and
  can be read without the system or any database. **Permissions are not in the repository** (owner,
  2026-10-03): they are kept in the database by document identifier, so that writing to the
  repository cannot change access, bypass FR-A-12 or the audit, and no member identifier enters a
  git history. This departs from the legacy project (LD-005). A lost database is covered by the
  backup (NFR-031). So for git collections the markdown files and their metadata are the source of truth,
  and the Yjs state kept in SQLite is a working copy rebuilt from them when missing.
- Comments stay in the database too; agents working in a repository reach them through the MCP
  server, which a binding can announce in the repository (OQ-029, FR-G-15).
- A git binary is a runtime requirement of the deployment (decision 8).
- The database has a single writer: writes are short transactions, and long work (indexing, git,
  exports) runs outside them, as decision-1 already requires.
- NFR-001 and NFR-002 are measured early on the chosen Node release, given the reported SQLite
  slowdown on Node 24.
- Decision 4 can put the search index in the same database (SQLite FTS5 with a Snowball extension)
  or beside it.
- Not chosen: PostgreSQL (a second service with no need at our size), JSON files (no transactions),
  isomorphic-git (no SSH).

Sources (2026-10-03): SQLite in production (jacar.es/en/sqlite-in-production-patterns-that-have-aged-well/,
kunalganglani.com/blog/sqlite-production-api-wal); node:sqlite and better-sqlite3 on Node 24
(github.com/forwardemail/sqlite-benchmarks, github.com/nodejs/node/issues/60719); Hocuspocus SQLite
and database extensions (tiptap.dev/docs/hocuspocus/server/extensions/sqlite,
tiptap.dev/docs/hocuspocus/server/extensions/database); isomorphic-git and SSH
(isomorphic-git.org, github.com/Vinzent03/obsidian-git/discussions/526); append-only tables with
triggers (alexwlchan.net/notes/2026/sqlite-triggers-to-catch-errors/).
