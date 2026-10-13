# Decisions pending

Updated 2026-10-08. Decisions awaiting the owner, with links (AGENTS.md §11). The decisions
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
| 16 | Package manager: pnpm 12 instead of pnpm 11 (replaces decision-9 point 2) | S1 | decision-16, accepted 2026-10-05; decision-9 superseded in part |
| 17 | Visual direction, design tokens, fonts and icon set (`frontend.md` §6, §7 point 1) | D, S2 | decision-17 (direction A, system fonts, Lucide), accepted 2026-10-06 |
| 18 | Component catalogue (`frontend.md` §7 point 1) | S2a | decision-18 (Storybook 10, stories as the component tests, dev-only), accepted 2026-10-07 |
| 19 | Export archive: format and libraries (FR-B-13, FR-B-14, FR-B-02) | S2b | decision-19 (zip of markdown with YAML front matter; yazl, yauzl, yaml), accepted 2026-10-08 (owner), after a deeper check on large exports and imports; NFR-017, AC-B-14-3 |
| 20 | Emoji set and its names (FR-B-20, task-59) | S2b | decision-20 (Twemoji SVGs from our own origin, everywhere; names from emojibase-data), accepted 2026-10-08 (owner); FR-C-15, AC-C-15-1 |
| 21 | Editor libraries and the stored form: Tiptap 3.31 and its MIT extensions, our callouts, footnotes, indent and Twemoji decoration, Hocuspocus 4.7 on `@fastify/websocket`; the editor's state stored, markdown made from it, git collections offering what markdown writes (FR-C-01 to FR-C-05, FR-C-15) | S3a | decision-21, accepted 2026-10-08 (owner), after a deeper check, with way E: the editor's state stored, markdown made from it; FR-C-01, FR-C-02, FR-B-19, AC-C-02-3 changed first |
| 22 | Attachments: upload as the request body, the type from the first bytes, served with sandboxing headers; `@fastify/helmet` and a strict CSP for the app (FR-C-10, FR-C-11, NFR-012, NFR-013) | S3a | decision-22, accepted 2026-10-12 (owner), checked in depth at primary sources, SVG shown inline at the owner's request; superseded by decision-23 (2026-10-12) |
| 23 | Content security policy as built, superseding decision-22: a per-answer nonce in `style-src`, given to React Aria by `<meta property="csp-nonce">` (its press and iOS scroll styles); `@fastify/helmet` 13.1.1 until 13.1.2 is seven days old (task-78) | S3a | decision-23, accepted 2026-10-12 (owner), after a deeper check; supersedes decision-22; the nonce through Vite's `html.cspNonce` is task-79, helmet 13.1.2 task-78 |
| 24 | The document drawn from its JSON: `@tiptap/static-renderer` for the share page (React elements) and the HTML export (a string, on the server, one inert file), print styles for paper (FR-B-24, FR-A-16, FR-C-15) | S3a | decision-24, accepted 2026-10-12 (owner) |
| — | Stemmer package (`@orama/stemmers` or Snowball's own JavaScript); listed as 19, then 21, until 2026-10-08, when the export archive and the editor took those numbers; numbered when it is written | S6 | to write |

## Process

| Item | Status |
|---|---|
| Requirements change after G2 (AGENTS.md §8), S3b step 1 (task-84.1). Problem: FR-C-01 wrote git mentions as links with the member's identifier, which AC-B-02-1 forbids in a repository; FR-B-02 did not say where a git document's images live; FR-D-01 did not say how a commit names its authors; UC-021 still showed a conflict, against decision-2. Change (owner's choices, 2026-10-13, after research): mentions as links to the member's e-mail address; images and attached files as files of the repository; authors with name and e-mail; UC-021 merging always; the document file format written in data-model.md; AC-C-01-2 and AC-B-02-2 added. Benefit: a repository readable on its own with no system identifier, as FR-B-02 promises. Downside: e-mail addresses stay in the git history. Validation: AC-C-01-2, AC-B-02-1, AC-B-02-2 in S3b | Proposed, for the owner's approval |
| AGENTS.md §11.2 allows only the `status:` field to be edited by hand in `backlog/`, but also asks the agent to fill a decision's sections, which the CLI cannot do. Proposed: allow filling and correcting the sections of a *proposed* decision by hand; an accepted one stays unchanged. | Accepted 2026-10-03; AGENTS.md §11.2 changed |
| Requirements change after G2 (AGENTS.md §8), from OQ-032. Problem: before permissions (S2) only administrators could use the system, and FR-A-06 let them read everything. Change: personal collections for every member (FR-B-16), invitations to members, who accept, or to groups, with immediate access each member may leave (FR-A-19), administrators kept out except through emergency access (FR-A-20, FR-A-06 changed), giving or archiving a collection without reading it (FR-B-17); capabilities A6 and B6. Benefit: every member uses S1; privacy from administrators within the system. Downside: more access rules; the limit (not private from whoever runs the server) must be shown. Validation: AC-A-06-3, AC-A-19-1 to AC-A-19-4, AC-A-20-1, AC-A-20-2, AC-B-16-1, AC-B-17-1. | Accepted 2026-10-05 (owner) |
| Requirements change after G2 (AGENTS.md §8), from the design iteration, step 1. Problem: the owner asked that long titles in the tree stay readable, and that colours be configurable. Change: one-line titles that scroll while pointed at, or wrap by choice (FR-F-11); an accent colour set by an administrator and refused when it fails AA contrast (FR-G-16, capability G4 widened); each member chooses light, dark or the device's setting (FR-F-12); OQ-033 resolved. Benefit: long titles readable; the system can carry the team's colour without losing accessibility. Downside: three more settings to build and test. Validation: AC-F-11-1, AC-F-11-2, AC-F-12-1, AC-G-16-1, AC-G-16-2. | Accepted 2026-10-06 (owner) |
| Requirements change after G2 (AGENTS.md §8), from the design iteration, step 4. Problem: a shared collection had only read and edit lists, and only the system's administrators could manage it, so a team could not have its own manager without making them administrators of everything. Change: three roles per shared collection, reader, writer and collection administrator, the last assigning roles, renaming the collection and revoking its public links (FR-A-07, FR-A-08, FR-A-12, FR-A-17, FR-A-18 changed); creating, deleting and binding to git stay with the system's administrators; a collection without a collection administrator falls to them. Benefit: delegated management per team. Downside: one more role to check on every endpoint (NFR-015). Validation: AC-A-07-2, AC-A-07-3, AC-A-18-2. | Accepted 2026-10-07 (owner) |
| Requirements change after G2 (AGENTS.md §8), from the design iteration, step 4. Problem: only administrators could bring a binding's changes in on demand; the owner asked why not everyone. Change: any member who may read a bound part may ask, one check at a time per binding and none sooner than a minute after the last (FR-G-03, FR-G-17); icons are searched by name in the member's language, and emoji are offered once an administrator turns them on (FR-B-20). Benefit: no wait for an administrator; emoji where a team wants them. Downside: more calls to the git host, bounded by the limit; emoji look different per device. Validation: AC-G-03-3, AC-G-17-1, AC-B-20-2. | Accepted 2026-10-07 (owner) |
| Requirements change after G2 (AGENTS.md §8), during S2a step 7. Problem: a personal collection is never opened to every member (FR-A-19), so a guide begun alone could not reach everyone. Change: its owner asks the administrators to make it shared, once and for good; invitations become roles (FR-B-21, in S5 with access requests). Benefit: what a member starts alone can become the team's, with administrators deciding. Downside: one more request to answer; no way back. Validation: AC-B-21-1, AC-B-21-2. | Accepted 2026-10-07 (owner) |
| Requirements change after G2 (AGENTS.md §8), from the design iteration, step 5. Problem: bindings could not be edited, only administrators could bind, and a binding's credential was one shared secret anyone binding could use. Change: whoever may bind a part edits or removes its binding (FR-G-01); the owner of a personal collection binds it, which may be git (FR-B-16); each git credential is its owner's, usable by others only when shared with groups or members they choose, none by default, never shown again (FR-G-18, FR-G-04). Benefit: members use git in their own space without an administrator, and no one's key is used without their consent. Downside: more credentials to store and audit; SSH hosts still need an administrator's approval (FR-G-05). Validation: AC-G-01-2, AC-G-01-3, AC-G-18-1. | Accepted 2026-10-07 (owner) |
