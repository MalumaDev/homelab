# State

Updated 2026-10-03.

## Phase

G3, architecture baseline: the owner approved the G2 to G3 gate on 2026-10-03. The G2 requirements
are approved (94 FR, 19 NFR, 23 UC, 146 AC; `make g2-exit` passes).

## Last iteration

task-29: G3 opened; the eight G3 decisions listed in order in `.agent/decisions-pending.md`;
decision-1 (TypeScript on Node.js) proposed. Earlier iterations: `backlog task list --plain`.

## Next

1. Decision 8, deployment, configuration, backup and health, checked at primary sources (L-002).
   decision-7 is accepted: MCP SDK v2, Streamable HTTP, personal tokens; OAuth-only clients later.
   decision-6 is accepted: React, Vite, Tiptap, React Aria, Lingui, service worker. decision-5 is accepted: openid-client, server-side sessions, Fetch Metadata.
   decision-4 is accepted: lexical search with SQLite FTS5 and Snowball stemmers; RAG through agents;
   semantic search possible later. decision-3 is accepted:
   git CLI for git collections, one SQLite database for the rest; permissions and comments never in
   git; FR-B-02 reworded; FR-G-15 added (MCP configuration in a bound repository).
2. `docs/engineering/frontend.md` §7, still open, is settled with decision 6.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
