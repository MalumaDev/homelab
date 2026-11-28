# Implementation plan

Status: Approved by the owner (slice order), 2026-10-03; each slice's own plan is written before it
starts. Task: task-38.

The order in which the system is built (AGENTS.md §5, G4), approved by the owner on 2026-10-03.
Each slice gets its own plan in `docs/plans/` before it starts (AGENTS.md §11.1, §12.2): steps, the
failing test each step starts from, the acceptance criteria it closes. Architecture:
[`../architecture/`](../architecture/README.md); how code is written:
[`../engineering/`](../engineering/README.md).

## Rules for every slice

- It ends with something a member can use, and its acceptance criteria pass as tests
  named after them (AGENTS.md §12.1).
- From S1 onwards, in every slice: interface texts in Italian and English (FR-G-13, NFR-021),
  accessibility to WCAG 2.2 AA (NFR-020), safe rendering (NFR-013), secrets out of logs (NFR-014),
  authorisation tests for every new endpoint and tool (NFR-015), the audit writer for every change
  (FR-D-08 to FR-D-10).
- Small decisions are taken before the slice that needs them (`.agent/decisions-pending.md`).

## Slices

| # | Slice | Requirements in scope | Exit: a member can… | Plan | Status |
|---|---|---|---|---|---|
| S1 | **Walking skeleton** | FR-A-01 to FR-A-06, FR-B-01, FR-B-04 (database collection, empty document), FR-B-16 (personal collections), FR-D-08 to FR-D-10 (audit writer), FR-G-13; NFR-010, NFR-011, NFR-040 to NFR-042, NFR-021 | sign in through the team's provider, see a collection, create and read a document, in Italian or English; the container runs behind a proxy; `make check` covers code | [s1-walking-skeleton.md](s1-walking-skeleton.md) | Done 2026-10-06, not released; open: task-52 to task-54 |
| D | **Design iteration** | `frontend.md` §6, §7 (legacy design brief) | see and agree the visual direction and mockups of the key screens | [d-design-iteration.md](d-design-iteration.md) | Done 2026-10-07; open: task-58, task-59, OQ-034 (in part), OQ-035 |
| S2a | **Permissions and tree** | FR-A-07 to FR-A-13 (roles per collection), FR-A-19, FR-B-03, FR-B-05, FR-B-06, FR-B-15, FR-B-18, FR-F-11, FR-F-12 | give roles in a collection, build and order a tree, narrow a document's permissions, invite to a personal collection, choose light or dark | [s2a-permissions-tree.md](s2a-permissions-tree.md) | Done, 2026-10-08; not released (S10). Open: task-61 (the client size budget), task-63 (the screen-reader walkthrough of NFR-020), task-64 (renaming a collection from its page), task-65 (the sidebar as a drawer at phone width) |
| S2b | **Sharing and organising** | FR-A-15 to FR-A-18, FR-B-07 to FR-B-10, FR-B-13, FR-B-14, FR-B-20, FR-B-22, FR-B-23, FR-C-15 (titles and names) | open the sidebar as a drawer at phone width, order their collections, drag collections and documents, share a public link, archive and trash, tag, export and import, give icons | [s2b-sharing-organising.md](s2b-sharing-organising.md) | Done, 2026-10-08; not released (S10). Open: task-70.14 (Lucide's keywords, a decision first), task-70.15 (the bundled Caddy checked with `make e2e-image`), task-71 (dragging on a real Safari), task-72 (refusing changes under a trashed document), task-73 (the end-to-end suite steady under load); OQ-035 (deleting a collection) stays open |
| S3a | **Editor and real time** (S3 split in two, owner, 2026-10-08) | FR-B-11, FR-B-12, FR-B-19, FR-B-24, FR-C-01 to FR-C-05, FR-C-10 to FR-C-12, FR-C-15 (the editor and the share link's page), FR-D-01, FR-D-02, in database collections | write together in real time with the full editor, with attachments; versions recorded; templates and collection descriptions; a document exported as HTML or printed to PDF | [s3a-editor-realtime.md](s3a-editor-realtime.md) | Done, 2026-10-13; not released (S10). Open: task-75, task-76, task-78, task-79, task-81, task-82, task-83; git collections in S3b |
| S3b | **Git collections** | FR-B-02, FR-C-02 (git files), FR-C-03 and FR-C-05 in git collections, FR-C-06, FR-D-01 (versions as commits) | the same editor over a repository on disk, every version a commit, changes made outside merged in | [s3b-git-collections.md](s3b-git-collections.md) | Done 2026-10-14 (task-84, subtasks task-84.1 to task-84.13); Open from it, as tasks: task-85 (an orderly stop, AC-NFR-030-2), task-86 (Saved once stored, AC-C-09-2), task-87 (front matter changed outside), task-88 (stories unsteady under load), task-90 (SQLite's fsync stopping the server); earlier: task-75, task-76, task-81, task-82; OQ-034 and OQ-035 stay open; AC-D-06-1 (S4), bindings (S9), FR-F-13 and FR-F-14 (S6). |
| S4 | **History and audit** | FR-D-03 to FR-D-07, FR-D-11; the configured retention of FR-D-10 (owner, 2026-10-05) | see a document's history, compare and restore versions; administrators see and export the audit | [s4-history-audit.md](s4-history-audit.md) | Done 2026-10-15 (task-91, subtasks task-91.1 to task-91.11); Open from it, as tasks: task-93 (Chromium's ERR_NO_BUFFER_SPACE, once), task-94 (a WebKit click past sign-out, once), task-95 (Read-only told to an editor while a document opens); earlier: task-87, task-88, task-90; left for their slices: an agent's versions and entries (S8), access requests' entries (S5), git sync's and SSH hosts' (S9), administration's other panels (S9); the history read past its newest 200 versions when a document has more. |
| S5 | **Working together** | FR-A-14, FR-B-21 (asking to make a personal collection shared, the same request and answer as FR-A-14), FR-E-01 to FR-E-15, FR-C-15 (comments and reactions) | comment, reply, react, mention, follow documents, get notifications, use the home | [s5-working-together.md](s5-working-together.md) | Done 2026-10-22 (task-97, subtasks task-97.1 to task-97.20; S5a 2026-10-16, S5b 2026-10-22); open from it, as tasks: task-100, task-101, task-102, task-104; agents' parts with S8 |
| S6 | **Finding** | FR-F-01 to FR-F-10, FR-F-13 (documents offered by `@`), FR-F-14 (the documents that link to one); NFR-002 measured | search in Italian and English, filter, navigate the tree, outline and palette | [s6-finding.md](s6-finding.md) | Approved 2026-11-06, in two: S6a done 2026-11-08 (search and the palette, task-105.1 to task-105.8; NFR-002 measured, p95 473 ms; task-106 fixed while closing it; AC-F-01-2's synced repository with S9); S6b done 2026-11-10 (inside a document: the outline, previous and next, find and replace, the layout, links by `@` and the documents linking to one, task-105.9 to task-105.16); the plan Done (task-105) |
| S7 | **Offline** | FR-C-07 to FR-C-09, FR-C-13, FR-C-14; NFR-030 | keep reading and editing the offline set without a connection | to write | Not started |
| S8 | **Agents** | FR-G-07 to FR-G-10, FR-G-14, FR-G-15 and AC-G-02-2 (from S9, owner 2026-11-10); NFR-012 for MCP; agents spending few tokens, an MCP server designed to be frugal and a command-line client with a skill (owner, 2026-11-06, task-107; their requirements in S8's first step) | connect an AI agent with a personal token and let it read, write and comment | [s8-agents.md](s8-agents.md) | Done 2026-11-27 (task-107, subtasks task-107.1 to task-107.11): one shared core with MCP and the command line as thin adapters, the OpenAPI document published (owner, 2026-11-26); tokens in the interface, locks on documents (FR-C-16), agents' commits and files in git; open from it, as tasks: task-120 (AC-G-22-2); next for agents: task-119, the desktop app |
| S9 | **Git sync and administration** | FR-G-01 to FR-G-06, FR-G-11, FR-G-12, FR-G-16 to FR-G-19, FR-A-20 (with FR-A-18's emergency section, AC-A-18-4), FR-B-17 | bind collections to external repositories; administrators manage members' views and collections, emergency access to personal ones | [s9-git-administration.md](s9-git-administration.md) | Approved 2026-11-10 (task-108), in two: S9a git sync, done 2026-11-24 (task-108.1 to task-108.12; open from it: task-109, task-113; over SSH the exit runs in `ssh-docker.test.ts`, not in a browser); S9b administration, done 2026-11-24 (task-108.13 to task-108.21; open from it: task-114, task-115); the plan Done (task-108) |
| S10 | **First release** | NFR-001, NFR-003, NFR-004 measured; NFR-031, NFR-032, NFR-043, NFR-050; AC-NFR-040-2; AC-A-02-1 (release suite) | install with the container or on Proxmox, back up, restore, upgrade, following the deployment guide | [s10-first-release.md](s10-first-release.md) | Approved 2026-11-28, not started |
| S11 | **Local accounts** (added by the owner 2026-11-25, task-116) | CON-006, FR-A-01 to FR-A-06 and AC-A-01-2 changed; new FRs and criteria for local accounts (step 1); NFR-012 | use homelab with no OIDC provider: an administrator gives members accounts with a username and password, the first one made at the first start | [s11-local-accounts.md](s11-local-accounts.md) | Done 2026-11-25, not yet released |
| S12 | **Desktop app** (asked by the owner 2026-11-26, task-119) | New FRs and criteria for local mode, several connections and moving a collection (step 1); CON-002 and the scope changed | use homelab alone with no server, hold connections to several servers, and move a local collection onto one | [s12-desktop-app.md](s12-desktop-app.md) | Done 2026-11-28, not yet released |

Every functional requirement is in exactly one slice; non-functional requirements not named above
apply from S1 onwards (Rules).

## Why this order

- S1 proves the whole chain (proxy, sign-in, server, database, client, checks) before features.
- The design iteration comes before the screens of S2, as `frontend.md` §6 requires.
- S3, the hardest part (real time, git, agents' merges later), comes early (G3 exit report, risk 1).
- Offline (S7) and agents (S8) build on the editor of S3 and the permissions of S2.
- S10 measures what can only be measured on the whole system, and writes the guide.

## Risks at the G4 to G5 gate

Checked in depth at primary sources on 2026-10-05 (task-49), most serious first.

| Risk | Finding | Handling |
|---|---|---|
| The toolchain for TypeScript 7 is young | oxlint's type-aware linting needs TypeScript 7 and covers 59 of typescript-eslint's 61 type-aware rules, with possible high memory use on very large code; its JS plugins (for `eslint-plugin-lingui`) are alpha and cannot use type information. | As decision-13 planned: no `useTsTypes`; the repository check for unlocalised text as fallback; TypeScript 6 with typescript-eslint if type-aware linting misbehaves. |
| S3, real time with git, is the hardest part | Hocuspocus 4.7 (September 2026, active repository) takes any `WebSocketLike` and a Fetch `Request` in `handleConnection`; the `@fastify/websocket` attachment of decision-10 needs a small adapter that builds that `Request`. Tiptap 3.31 collaboration, `@tiptap/y-tiptap` 3, Hocuspocus 4 and y-indexeddb 9 all accept Yjs 13. | S3 comes early (above); decision-10's integration test covers connect, sync, read-only and refusal. |
| pnpm 12 is out | pnpm 12.0 was released on 2026-08-26 and is `latest` (12.9.1); decision-9 chose pnpm 11, still maintained (11.28). 12 refuses unknown settings in `pnpm-workspace.yaml`, so a misspelt safety setting such as `minimumReleaseAge` no longer passes silently. | decision-16 (accepted 2026-10-05): pnpm 12, a Rust rewrite six weeks old, with pnpm 11 as fallback. |
| Node.js 26 is not LTS yet | Node 26 is *Current* until its Active LTS starts on 2026-10-28; Node 24 enters maintenance on 2026-10-20. Vitest 5, Kysely 0.29, Hocuspocus 4, Lingui 6, Vite 8 and Playwright 1.63 declare Node 26 or a range that includes it. `better-sqlite3` 13 ships Node-API prebuilt binaries in its package for Linux (glibc and musl), macOS and Windows, with no install script, so it needs no build on Node 26. | S1 starts on Node 26; LTS arrives before S1 ends. |
| The MCP SDK v2 moves fast | `@modelcontextprotocol/server` went from 2.0.0 (2026-07-27) to 2.3.1 (2026-10-05). | Exact pins (decision-9); S8 reads the release notes before it starts. |
| `fastify-type-provider-zod` is a community project | See decision-15, findings 8 and 10. | The Fastify organisation's fork replaces it by an import. |
| Group changes reach the system at the next sign-in | Group claims are read at sign-in; standard OIDC gives no push of group changes without SCIM or periodic re-reading. | Session length is configurable (FR-A-04); re-reading groups would be a new decision. |

Sources: npm registry (`npm view`, `npm pack` of `better-sqlite3` 13.0.3 and `@hocuspocus/server` 4.7.0);
Node.js release schedule (github.com/nodejs/Release); pnpm 12.0.0 release notes
(github.com/pnpm/pnpm/releases/tag/v12.0.0); oxlint type-aware linting
(oxc.rs/docs/guide/usage/linter/type-aware.html) and JS plugins (oxc.rs/docs/guide/usage/linter/js-plugins.html);
Hocuspocus repository (github.com/ueberdosis/hocuspocus); Dex OIDC connector documentation on group claims.
