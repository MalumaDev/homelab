---
id: decision-8
title: >-
  Deployment: one container, reverse proxy for HTTPS, built-in scheduled
  backups, migrations at start
date: '2026-10-03 16:45'
status: proposed
---
## Context

G3 decision 8, the last of `.agent/decisions-pending.md`, after decision-1 (Node.js), decision-2
(Hocuspocus in the server process), decision-3 (one data directory: the SQLite file, git
repositories, attachments, the credentials key) and decision-7 (MCP over HTTP). Requirements:

- one deployment per team, on one server (ASM-002), growing by more resources (NFR-004);
- HTTPS everywhere, secure cookies (NFR-010);
- a confirmed change survives a crash (NFR-030);
- everything backed up by a documented procedure and restored on a clean server within an hour;
  automatic backups on a configured schedule, daily by default, which can be turned off (NFR-031);
- upgrades keep every piece of data (NFR-032);
- everything an operator sets is configuration, no code change (NFR-040);
- a health address for monitoring (NFR-041); structured logs with the request ID, no personal
  content (NFR-042).

The legacy project ran as Node processes started by scripts, with JSON files under one data
directory and no backup procedure (LD-010).

### Findings at primary sources (2026-10-03)

1. **SQLite backups.** `better-sqlite3`'s `.backup()` copies a live database online, in steps, while
   it stays in use; it restarts if a *different* connection writes meanwhile. SQLite's `VACUUM INTO`
   writes a consistent, minimal snapshot, at a higher CPU cost and not incrementally.
2. **Git backups.** `git bundle create <file> --all` puts every ref and commit of a repository into
   one file, `git bundle verify` checks it, and `git clone <file>` restores it; it leaves out local
   state such as the working tree and configuration, which we do not need.
3. **Continuous replication.** Litestream streams SQLite's write-ahead log to S3-compatible storage
   with point-in-time restore, at 1 to 3% CPU; it needs an object store.
4. **HTTPS.** Caddy obtains and renews certificates automatically for public names, issues its own
   for private names, redirects HTTP to HTTPS, and proxies WebSockets.
5. **Images.** The official Node.js images have slim variants (Debian-based) without git or SSH,
   which are installed in the image; running as a non-root user is the standard practice.

### Options

| Topic | Chosen | Alternatives and why not |
|---|---|---|
| Packaging | One container image (OCI), with a reference Compose file | Bare Node with a service manager: supported, but not the reference; Kubernetes: beyond one team on one server |
| HTTPS | A reverse proxy in front; Caddy in the reference Compose file | TLS inside the Node server: certificate renewal becomes ours |
| Backups | Built in, scheduled: SQLite online backup, a bundle per git repository, a copy of attachments | Litestream only: needs an object store, which many teams will not have; can be added beside ours; file-system snapshots: depend on the host |
| Upgrades | Versioned schema migrations applied at start, after an automatic backup | Manual migration steps: break NFR-032's "no manual step beyond the documented one" |

## Decision

Proposed:

1. **One container image** built from the official Node.js LTS slim image, with git and an SSH client
   installed, running as a non-root user. All data lives in **one mounted volume**, the data
   directory of decision-3. One process serves the web client, the API, real-time editing
   (Hocuspocus, decision-2) and MCP (decision-7) on one port.
2. A **reference Compose file** puts **Caddy** in front for automatic HTTPS and WebSocket proxying
   (NFR-010); any reverse proxy may replace it. The system trusts the proxy's forwarded headers only
   from a configured address.
3. **Configuration** comes from environment variables, with `_FILE` variants for secrets, checked at
   start: the system refuses to start with an incomplete OIDC configuration or an invalid value
   (NFR-040). Everything listed in NFR-040 is a setting, including the backup schedule.
4. **Health**: a liveness address (the process answers) and a readiness address (the database opens,
   the data directory is writable, the identity provider's discovery document is reachable), each
   reporting which part fails (NFR-041). **Logs** are JSON lines on standard output, carrying the
   request ID, never secrets, tokens or document content (NFR-042).
5. **Backups** (NFR-031): on the configured schedule (daily by default; can be turned off) and on
   demand, the system writes one dated backup: the SQLite database through the online backup API (on
   the server's own connection), a `git bundle --all` per repository, the attachments, and a manifest
   with checksums; it keeps a configured number of backups in a configured directory, which the
   operator mounts wherever they keep backups. A documented **restore** command rebuilds a data
   directory from a backup on a clean server; AC-NFR-031-1 times it.
6. **Upgrades** (NFR-032): schema changes are numbered migrations, applied at start inside a
   transaction, after an automatic backup; a release refuses to start on a database newer than
   itself.
7. Durability (NFR-030): the database runs with WAL and synchronous writes for committed transactions;
   a change is confirmed to the member only after it is committed.

## Consequences

- The deployment guide (operations documentation) is written with the first release: installation,
  configuration reference, backup, restore and upgrade.
- Off-site copies are the operator's choice: the backup directory can be any mounted storage, and
  Litestream can replicate the database continuously beside the built-in backups.
- The data-access library and its migration tool are chosen at implementation (a small decision),
  within decision-3.
- One process means one server; scaling out later goes through Hocuspocus's Redis extension
  (decision-2) and a second database (decision-3), each a new decision.
- Not chosen: bare-metal as the reference, Kubernetes, TLS in Node, Litestream as the only backup,
  manual migrations.

Sources (2026-10-03, primary): better-sqlite3 API, `.backup()` (github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md);
SQLite `VACUUM INTO` (sqlite.org/lang_vacuum.html); git bundle (git-scm.com/docs/git-bundle); Litestream
(jacar.es/en/litestream-near-real-time-replication-for-sqlite/); Caddy automatic HTTPS
(caddyserver.com/docs/automatic-https); official Node.js images (github.com/nodejs/docker-node,
oneuptime.com/blog/post/2026-01-16-docker-run-non-root-user/markdown).
