# Decisions pending

Updated 2026-10-05. Decisions awaiting the owner, with links (AGENTS.md §11). The decisions
themselves are in `backlog/decisions/` (AGENTS.md §11.2).

## G3: architecture decisions, in the order they depend on each other

| # | Decision | Serves | Status |
|---|---|---|---|
| 1 | Language and runtime | everything below | decision-1, accepted 2026-10-03 |
| 2 | Real-time and offline engine: how documents merge in the browser, on the server and for agents | FR-C-03 to FR-C-09, FR-C-13, NFR-003, NFR-030 | decision-2, accepted 2026-10-03; FR-C-06 and FR-C-08 changed |
| 3 | Storage: git, the database, and where real-time state, the search index and settings live when there is no database | FR-B-01, FR-B-02, FR-D-01, FR-D-06, FR-G-01 to FR-G-06 | decision-3, accepted 2026-10-03; FR-B-02 reworded, permissions out of git |
| 4 | Search library | FR-F-01 to FR-F-05, NFR-002, OQ-025 | decision-4, accepted 2026-10-03 |
| 5 | OIDC client library and session | FR-A-01 to FR-A-05, NFR-010, NFR-011 | decision-5, accepted 2026-10-03 |
| 6 | Frontend: framework, component system, translations, accessibility primitives | `docs/engineering/frontend.md` §7 and §8, FR-G-13, NFR-020, NFR-021, NFR-050 | decision-6, accepted 2026-10-03 |
| 7 | MCP server: SDK and network transport | FR-G-07 to FR-G-10, FR-G-14, FR-G-15 | decision-7, accepted 2026-10-03 |
| 8 | Deployment, configuration, backup and health | NFR-031, NFR-032, NFR-040, NFR-041, NFR-043 | decision-8, accepted 2026-10-03 |

Each accepted decision is followed by its part of `docs/architecture/` (context, containers,
components, data model, interfaces).

## G4: small decisions, before the slice that needs them

Each one is a `decision-<n>`, checked at primary sources (L-002).

| # | Decision | Needed by | Status |
|---|---|---|---|
| 9 | Package manager and pinned versions (Node release, lockfile, safety settings) | S1 | decision-9, accepted 2026-10-03 |
| 10 | HTTP framework for the server (with the MCP SDK and Hocuspocus adapters) | S1 | decision-10 (Fastify 5), accepted 2026-10-04 |
| 11 | Data access library and migrations for SQLite | S1 | decision-11 (Kysely), accepted 2026-10-04 |
| 12 | Test tools: unit, component, end-to-end, accessibility checks; the OIDC test provider | S1 | decision-12 (Vitest, Playwright, axe, oidc-provider), accepted 2026-10-04 |
| 13 | Lint, formatting and import-boundary rules | S1 | decision-13 (TypeScript 7, oxlint, Prettier), accepted 2026-10-04 |
| 14 | Client routing and server-state caching | S1 | decision-14 (TanStack Router and Query), accepted 2026-10-05 |
| 15 | Run-time validation of server responses (owner: decided at G3, still open) and the generated API client | S1 | decision-15 (Zod 4 contract, responses validated on the server), accepted 2026-10-05; NFR-016 |
| 16 | Stemmer package (`@orama/stemmers` or Snowball's own JavaScript) | S6 | to write |

## Process

| Item | Status |
|---|---|
| AGENTS.md §11.2 allows only the `status:` field to be edited by hand in `backlog/`, but also asks the agent to fill a decision's sections, which the CLI cannot do. Proposed: allow filling and correcting the sections of a *proposed* decision by hand; an accepted one stays unchanged. | Accepted 2026-10-03; AGENTS.md §11.2 changed |
