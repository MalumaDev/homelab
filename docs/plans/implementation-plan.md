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
| S1 | **Walking skeleton** | FR-A-01 to FR-A-06, FR-B-01, FR-B-04 (database collection, empty document), FR-B-16 (personal collections), FR-D-08 to FR-D-10 (audit writer), FR-G-13; NFR-010, NFR-011, NFR-040 to NFR-042, NFR-021 | sign in through the team's provider, see a collection, create and read a document, in Italian or English; the container runs behind a proxy; `make check` covers code | [s1-walking-skeleton.md](s1-walking-skeleton.md) | Plan approved 2026-10-05, task-48 |
| D | **Design iteration** | `frontend.md` §6, §7 (legacy design brief) | see and agree the visual direction and mockups of the key screens | to write | Not started |
| S2 | **Permissions and tree** | FR-A-07 to FR-A-19, FR-B-03, FR-B-05 to FR-B-15 | organise documents in a tree, set read and edit permissions, archive, trash, tag, use templates, share, export and import | to write | Not started |
| S3 | **Editor and real time, git included** | FR-B-02, FR-C-01 to FR-C-06, FR-C-10 to FR-C-12, FR-D-01, FR-D-02 | write together in real time with the full editor, in database and git collections, with attachments; versions recorded | to write | Not started |
| S4 | **History and audit** | FR-D-03 to FR-D-07, FR-D-11 | see a document's history, compare and restore versions; administrators see and export the audit | to write | Not started |
| S5 | **Working together** | FR-E-01 to FR-E-13 | comment, reply, react, mention, follow documents, get notifications, use the home | to write | Not started |
| S6 | **Finding** | FR-F-01 to FR-F-10; NFR-002 measured | search in Italian and English, filter, navigate the tree, outline and palette | to write | Not started |
| S7 | **Offline** | FR-C-07 to FR-C-09, FR-C-13, FR-C-14; NFR-030 | keep reading and editing the offline set without a connection | to write | Not started |
| S8 | **Agents** | FR-G-07 to FR-G-10, FR-G-14; NFR-012 for MCP | connect an AI agent with a personal token and let it read, write and comment | to write | Not started |
| S9 | **Git sync and administration** | FR-G-01 to FR-G-06, FR-G-11, FR-G-12, FR-G-15, FR-A-20, FR-B-17 | bind collections to external repositories; administrators manage members' views and collections, emergency access to personal ones | to write | Not started |
| S10 | **First release** | NFR-001, NFR-003, NFR-004 measured; NFR-031, NFR-032, NFR-043, NFR-050; AC-NFR-040-2; AC-A-02-1 (release suite) | install with the container or on Proxmox, back up, restore, upgrade, following the deployment guide | to write | Not started |

Every functional requirement is in exactly one slice; non-functional requirements not named above
apply from S1 onwards (Rules).

## Why this order

- S1 proves the whole chain (proxy, sign-in, server, database, client, checks) before features.
- The design iteration comes before the screens of S2, as `frontend.md` §6 requires.
- S3, the hardest part (real time, git, agents' merges later), comes early (G3 exit report, risk 1).
- Offline (S7) and agents (S8) build on the editor of S3 and the permissions of S2.
- S10 measures what can only be measured on the whole system, and writes the guide.
