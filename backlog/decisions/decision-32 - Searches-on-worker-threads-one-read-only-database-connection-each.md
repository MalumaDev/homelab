---
id: decision-32
title: 'Searches on worker threads, one read-only database connection each, so more cores serve more people'
date: '2026-11-29 10:00'
status: accepted
---
## Context

NFR-004 asks that five times the reference load meet NFR-001 to NFR-003 by giving the server more resources, with
no change to the system. S10 step 1 ([`docs/plans/s10-first-release.md`](../../docs/plans/s10-first-release.md),
task-129.1) measured it with `make measure`: the release image started with set resources, the load from outside.

### Findings (2026-11-29)

1. **The reference load is met with 1 CPU and 1 GB** (ten minutes each, 95th percentile): a document opened in
   119 ms, a search answered in 118 ms, every real-time change seen within 49 ms.
2. **At five times it, with 4 CPUs and 4 GB, search is not.** 95% of searches answered within 1,660 ms (5,120 ms
   before step 1 made each search about four times cheaper: covering indexes, words matched by the index's row keys,
   stems cached); opening a document 824 ms, close to its second. The server used one core of the four: Node runs
   JavaScript on one thread, and `better-sqlite3` answers on the thread that asks (its own documentation: "fast
   enough to use in the main thread" for most applications). Five times the people searching five times the
   documents is about 25 times the work, on the same one core.
3. **SQLite lets readers run beside the writer.** In WAL mode, which `openDatabase` sets, "writers do nothing that
   would interfere with the actions of readers", with one writer at a time (sqlite.org/wal.html). A read-only
   connection per thread reads while the main thread writes.
4. **`better-sqlite3`'s own pattern for slow queries is a pool of worker threads,** one per available core, each
   opening its own connection, a queue in the main thread handing each job to an idle worker and starting again a
   worker that crashes (github.com/WiseLibs/better-sqlite3, docs/threads.md). `node:worker_threads` is part of
   Node 26 (decision-9): no new dependency.
5. **Alternatives.** Several server processes (Node's `cluster`) would split real-time editing, which needs one
   process per document (decision-2's Hocuspocus), and the in-memory rate counters (NFR-012); a search server beside
   SQLite (decision-4 chose SQLite FTS5) is a new service to install and back up. Neither is needed for the
   measured shortfall.

## Decision

Accepted by the owner on 2026-11-29: the results at the reference load are enough, one worker is the minimum, and
the operator decides to use more.

1. **Searches run on a pool of worker threads** (`node:worker_threads`): **one by default, never fewer**, so that a
   search never runs in the main thread, even on the smallest server; the operator gives more with
   `HOMELAB_SEARCH_WORKERS` when they give the server more cores (owner, 2026-11-29). The deployment guide says to set
   it to the cores given; `make measure` sets it to 4 at five times the reference load.
2. **Each worker opens the database read-only** (`readonly`, `fileMustExist`, `query_only`), with the same
   `folded` function and statistics, and runs the whole search (`findDocuments`: the match, the access rule, the
   passages); the main thread authenticates, sends the member and the query, and answers with the results.
3. **The main thread keeps every write**, the search index's updates included (decision-27): only reads move.
4. **A worker that fails is started again**; the search waiting on it is answered with an error and the next goes to
   another worker.
5. **Agents' searches** (the agents' core the MCP server and the command-line client share, decision-30) go
   through the same pool.

## Consequences

- Five times the reference load is served by giving the server more cores and as many workers, as NFR-004 asks (a
  setting, not a change to the system); `make measure` checks
  it at each release. Opening a document gains its main thread back from searches.
- Each worker holds its own connection and page cache: memory grows with the cores (measured in the step).
- A search reads a snapshot that may lag a write by the instant WAL takes to show it, as any second connection does.
- The server's tests run searches through a pool of one worker, as the smallest server does.
- Sources: sqlite.org/wal.html; github.com/WiseLibs/better-sqlite3 docs/threads.md and docs/performance.md;
  nodejs.org/api/worker_threads.html.
