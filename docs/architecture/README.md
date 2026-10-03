# Architecture

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

The architecture baseline (AGENTS.md §5, G3), built from the eight accepted decisions in
`backlog/decisions/` (decision-1 to decision-8) and the approved requirements in
[`../requirements/`](../requirements/). Statements here are [ND] unless tagged otherwise; each names
the decision or requirement it rests on.

| Document | Holds |
|---|---|
| [context.md](context.md) | The system, the people and the systems around it |
| [containers.md](containers.md) | What runs where: browser client, server process, data directory |
| [components.md](components.md) | The server's and client's modules, and the rules between them |
| [data-model.md](data-model.md) | What is stored, where, and the main tables |
| [interfaces.md](interfaces.md) | The HTTP API, the real-time channel, MCP, webhooks, health |
| [deployment.md](deployment.md) | Container image, Proxmox LXC, reverse proxy, configuration, backups |
| [cross-cutting.md](cross-cutting.md) | Permissions, audit, security, languages, offline, errors |

## Decisions at a glance

| Decision | Choice |
|---|---|
| decision-1 | TypeScript, server on Node.js LTS and browser client |
| decision-2 | Yjs documents, Hocuspocus sync server, y-indexeddb offline; changes always merge, overlaps reported |
| decision-3 | Git CLI for git collections; one embedded SQLite database for everything else; permissions and comments never in git |
| decision-4 | Lexical search with SQLite FTS5 and Snowball stemmers (Italian, English); RAG through agents |
| decision-5 | openid-client, server-side sessions, Fetch Metadata against CSRF |
| decision-6 | React and Vite, Tiptap 3 (MIT), React Aria Components, Lingui, service worker |
| decision-7 | Official MCP TypeScript SDK v2, Streamable HTTP, personal bearer tokens |
| decision-8 | One container or a Proxmox LXC script; any reverse proxy; built-in backups; migrations at start |
