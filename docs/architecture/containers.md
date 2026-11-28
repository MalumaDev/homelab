# Containers

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

"Container" in the C4 sense: a separately running or separately stored part. There are three.

```mermaid
flowchart TB
  subgraph browser["Browser (member's device)"]
    ui["Web client<br/>React, Tiptap, React Aria, Lingui"]
    sw["Service worker<br/>app shell offline"]
    idb[("IndexedDB<br/>offline set (Yjs)")]
    ui --- sw
    ui --- idb
  end

  subgraph server["Server process (Node.js LTS, one port)"]
    http["HTTP layer<br/>API, sessions, CSRF, static files"]
    collab["Real-time<br/>Hocuspocus"]
    mcp["MCP endpoint<br/>SDK v2, Streamable HTTP"]
    jobs["Background work<br/>versions, indexing, git sync, backups"]
    core["Domain modules<br/>(components.md)"]
    http --> core
    collab --> core
    mcp --> core
    jobs --> core
  end

  subgraph data["Data directory (one volume)"]
    db[("SQLite (WAL)<br/>system database + FTS5 index")]
    repos[("Git repositories<br/>git collections")]
    files[("Attachments")]
    key[("Credentials key")]
    backups[("Backups<br/>(configured directory)")]
  end

  ui -->|"HTTPS JSON"| http
  ui <-->|"WebSocket: Yjs sync, awareness"| collab
  core --> db
  core --> repos
  core --> files
  jobs --> backups
```

| Container | Technology | Responsibility | Rests on |
|---|---|---|---|
| Web client | React + Vite, Tiptap 3, React Aria Components, Tailwind, Lingui | Every screen; editing with the shared editor schema; shows only what the member may do | decision-6, FR-A-13 |
| Service worker | vite-plugin-pwa | The app opens offline | decision-6, FR-C-07 |
| IndexedDB | y-indexeddb | The offline set's Yjs documents; synced on reconnect | decision-2, FR-C-13 |
| Server process | Node.js LTS, TypeScript | API, sessions, real-time sync, MCP, background work, in one process | decision-1, decision-2, decision-7 |
| SQLite database | better-sqlite3, WAL | Everything except git content and attachment bytes; the search index | decision-3, decision-4 |
| Git repositories | git CLI | Git collections' documents and history; bound remotes | decision-3, FR-B-02 |
| Attachments | Files | Images and files, served after a permission check | decision-3, FR-C-11 |
| Backups | Files in a configured directory | Dated backups with a manifest | decision-8, NFR-031 |
| Desktop app (S12) | Electron (`packages/desktop`) | A window onto the server process above, run beside it on the person's computer by the official Node on `127.0.0.1` with `HOMELAB_DESKTOP` on, and stopped with the app; no Node in its pages, other addresses opened in the person's browser. It holds connections to servers too (`connections.json` in its folder: a name and an origin each), each opened in a window of its own with its own session partition (`persist:<id>`), switched to from its Connections menu; the local server's page `/connections` manages them through a preload bridge that the main process answers only for that window; it moves a local collection onto a server there too, with each side's own session: the server's collections where the person may create documents (or that they must sign in first), the local export, the server's import, then the local collection marked moved (FR-G-27); a connection removed takes its window, its partition's data and, by the next start, its folder; no page is given a permission but writing to the clipboard; the port agents reach the local server at is the person's, set on that page and kept in `settings.json` (41780 until changed), the server started again at a new one (FR-G-24) | decision-31, FR-G-23, FR-G-24, FR-G-26, FR-G-27 |

Heavy work (indexing, git operations, exports, backups) runs off the request path so that one
process meets NFR-001 to NFR-003 (decision-1). Scaling out later goes through Hocuspocus's Redis
extension and a second database, each a new decision (decision-2, decision-3, NFR-004); the rate-limit
counters, kept in memory today (NFR-012), then move to a shared store too (owner, 2026-10-06).
