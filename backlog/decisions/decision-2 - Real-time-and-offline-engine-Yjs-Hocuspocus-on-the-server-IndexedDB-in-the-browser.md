---
id: decision-2
title: >-
  Real-time and offline engine: Yjs, Hocuspocus on the server, IndexedDB in the
  browser
date: '2026-10-03 13:34'
status: accepted
---
## Context

G3 decision 2 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js). It decides
how a document's changes merge between browsers, the server and agents, and how changes are kept
while offline. It serves:

- real-time editing in every collection, changes seen within a second, nobody's change lost
  (FR-C-03, FR-C-05, NFR-003, OQ-019);
- presence, agents shown as agents (FR-C-04);
- permissions checked when a connection opens and for every change (FR-C-12);
- offline editing of the offline set, sent on reconnect, status always shown (FR-C-07 to FR-C-09,
  FR-C-13);
- agents changing a document being typed in (FR-G-07, FR-C-03);
- a confirmed change survives a restart; growth by more resources, not redesign (NFR-030, NFR-004).

Merge engine (a CRDT), checked on 2026-10-03:

| Option | For | Against |
|---|---|---|
| Yjs | The production default, by far the largest ecosystem of editor bindings, servers and browser storage; used by the legacy project (LD-007) | History of changes is not a first-class model (versions are recorded by us, FR-D-02) |
| Automerge | Git-like change history built in; offline-first | Smaller ecosystem; fewer rich-text editor bindings |
| Loro | Fastest in benchmarks; good nested structures | Youngest; smallest ecosystem |

Sync server for Yjs, self-hosted:

| Option | For | Against |
|---|---|---|
| Hocuspocus (v4, May 2026, MIT) | Built for document collaboration by the Tiptap team; hooks to authenticate a connection, make it read-only, and reject any message before it is applied; ordered processing of updates; extensions for persistence and for horizontal scaling (Redis); runs on Node 22+; used by the legacy project | Ties us to one maintainer's release cycle |
| y-websocket server | The reference server; simple | No authentication or authorisation hooks of its own; one process, no built-in scaling |
| y-redis | Scalable, with auth and pluggable persistence | Smaller community; fewer hooks for per-message permission checks |
| y-sweet (Rust) | Offline support in its provider; storage on S3 | Not Node (decision-1); its company joined another, so its future is less clear |
| Hosted services (Liveblocks, PartyKit) | Nothing to run | Not self-hosted (vision.md, principle 1) |

Browser storage for offline: the standard is **y-indexeddb**, which keeps every change of a Yjs
document in the browser's IndexedDB and syncs only the missing changes on reconnect.

**One requirement does not fit as written.** A CRDT never produces a conflict: concurrent changes to
the same sentence are both kept, interleaved, and every copy converges to the same text. FR-C-08 asks
that overlapping offline changes be "shown to the member as a conflict" and FR-C-06 that a member
"merges them" before saving. Building a conflict dialog on top of a CRDT means detecting overlaps
ourselves and holding changes back, which works against real-time editing. See Consequences.

## Decision

Accepted by the owner on 2026-10-03, with the change to FR-C-06 and FR-C-08 below:

1. **Yjs** is the document model in the browser, on the server and for agents.
2. **Hocuspocus** is the sync server, in the Node.js server process (decision-1):
   - a connection is authenticated with a short-lived token and opened read-only for a reader
     (FR-A-10, FR-C-12);
   - every incoming change is checked against the member's current permission before it is applied,
     and refused if they may no longer edit (FR-C-12);
   - presence uses Yjs awareness, carrying "agent" and the member it acts for (FR-C-04, CON-009);
   - more than one server process is possible through the Redis extension, when NFR-004 needs it.
3. **y-indexeddb** keeps the offline set in the browser (FR-C-07, FR-C-13): documents of the set are
   loaded into IndexedDB while online, edited offline, and synced on reconnect; the client shows
   saved, sending or offline (FR-C-09).
4. **Agents** write through the server: their markdown is turned into the editor's document with the
   editor's own schema (decision-1) and applied to the live Yjs document as one change, so it merges
   with people's typing (FR-G-07, FR-C-03).
5. **Versions** are recorded from the Yjs document on the interval of FR-D-02 and when the last
   participant leaves; where they are stored is decision 3.

## Consequences

- **FR-C-08 and FR-C-06 changed (owner, 2026-10-03, AGENTS.md §8),** with FR-G-03, AC-C-06-1,
  AC-C-08-2, AC-G-03-2, UC-011, UC-012, scope C3 and the glossary: offline
  changes, and changes made to a git collection's files outside the system, are always merged
  automatically; where they touched a paragraph that someone else also changed in the meantime, the
  member is told and shown the difference with the previous version, and can undo from the history
  (FR-D-04, FR-D-05). Nothing is held back or lost. AC-C-08-2 and AC-C-06-1 change with them.
- Decision 3 must say where the Yjs state and the versions are kept, including in a deployment
  without a database (FR-B-02); Hocuspocus has persistence extensions (database, SQLite, S3).
- Decision 6 (frontend) picks an editor with a Yjs binding; Tiptap, from the same team as
  Hocuspocus, is the obvious candidate to check.
- One server process is enough at the reference load; scaling out adds Redis.
- Not chosen: Automerge and Loro (ecosystem), y-websocket (no permission hooks), y-redis and y-sweet
  (fewer hooks; not Node), hosted services (not self-hosted).

Sources (2026-10-03): Yjs, Automerge and Loro compared (pkgpulse.com/guides/yjs-vs-automerge-vs-loro-crdt-libraries-2026);
Hocuspocus 4 release (tiptap.dev/blog/release-notes/hocuspocus-4-stable-release); Hocuspocus hooks
(tiptap.dev/docs/hocuspocus/server/hooks); Hocuspocus scalability (tiptap.dev/docs/hocuspocus/guides/scalability.md);
self-hosted Yjs servers (pkgpulse.com/guides/liveblocks-vs-partykit-vs-hocuspocus-realtime-2026,
discuss.yjs.dev/t/y-redis-an-alternative-backend-to-y-websocket/2509); offline with y-indexeddb
(docs.yjs.dev/getting-started/allowing-offline-editing, tiptap.dev/docs/guides/offline-support);
y-sweet offline (jamsocket.xyz/blog/y-sweet-offline-support); CRDT merges without conflicts
(knogin.com/en/developers/crdt-offline-collaboration).
