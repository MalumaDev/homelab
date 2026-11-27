# Scope

Status: Approved by the owner (G1), 2026-10-02. Task: task-17.

What the system does, as capabilities grouped in areas A to G. Each area's letter is the letter of
its requirements at G2 (`FR-<letter>-##`, AGENTS.md §10). Exclusions:
[out-of-scope.md](out-of-scope.md).

[NR] Every capability is accepted for the new system. *Provenance* says why: **Legacy** = what
`homelab-v2` does, accepted by the owner as the source of truth (CON-001); **Owner** = an owner
answer that adds to or changes the legacy behaviour. *Origin* is the evidence.

## A. Access

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| A1 | Sign-in and sign-out through the team's OIDC provider, any standard one, or with local accounts an administrator makes, either or both as configured; the session carries the user's identity and groups. | Owner | CON-006, LD-002, LD-003; local accounts, owner, 2026-11-25 (task-116) |
| A2 | Administrators are the members of one configured group. | Legacy | LD-004 |
| A3 | Read and edit permissions per collection and document, by group and by user, inherited and only ever narrowed; reading includes commenting. | Owner | CON-005, CON-010, LD-005 |
| A4 | A signed-in user without access can ask for it. | Legacy | `legacy:server/routes/api.ts:613` |
| A5 | A public share link shows one document, read-only, without sign-in; it can be revoked. | Legacy | LD-012 |
| A6 | A personal collection's owner invites members, who accept, or groups, whose members get access at once and may leave; administrators reach it only through emergency access, read-only, for a limited time, with a reason, audited and notified to the owner. | Owner | OQ-032 |

## B. Organising content

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| B1 | Collections, each with its storage (git repository or database) and default permissions; administrators create them. | Legacy | LD-006, `legacy:server/routes/api.ts:762` |
| B2 | Documents nested in a tree: create, rename, move, reorder. | Legacy | `legacy:server/routes/api.ts:104-261` |
| B3 | A document's lifecycle: active, archived, in the trash, deleted. | Legacy | LD-009 |
| B4 | Tags on documents; templates to start new documents from. | Legacy | `legacy:server/routes/api.ts:723-747` |
| B5 | Export a collection, and import one, in the system's own format; export a document as HTML, or print it to PDF (owner, 2026-10-12). | Legacy | `legacy:server/routes/api.ts:553-572` |
| B6 | Personal collections: every member creates their own, private to them and to those they invite, administrators included. | Owner | OQ-032 |

## C. Writing

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| C1 | A rich-text editor (headings, lists, tasks, tables, code, links, callouts, footnotes) whose content is stored without loss and made into markdown; a git collection's files are plain markdown (owner, 2026-10-08, decision-21). | Legacy | `legacy:shared/content-extensions.ts`, `legacy:tests/markdown-roundtrip.test.ts` |
| C2 | Real-time editing by several people and agents at once. | Legacy | LD-007, CON-008 |
| C3 | Changes made offline or to a git collection's files outside the system are merged automatically; where they overlap someone else's change, the member is told and can review and undo it. In the legacy project this was an explicit save with a manual merge, which real-time editing everywhere and a CRDT replace (OQ-019, decision-2). | Owner | LD-007, OQ-019, decision-2 |
| C4 | Editing offline; changes are merged when the connection returns, and overlaps with others' changes are reported (decision-2). | Owner | CON-003 |
| C5 | Images and files attached to documents, including a cover image. | Legacy | `legacy:server/routes/api.ts:443` |

## D. History and audit

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| D1 | Every document's history, the difference between two versions, and restoring any version without losing later ones. | Legacy | LD-008 |
| D2 | An audit of sign-ins, content changes, sharing and administration, telling people and agents apart. | Owner | LD-013, CON-009 |

## E. Working together

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| E1 | Comments anchored in a document, with replies and reactions. | Legacy | `legacy:shared/types.ts:73-83` |
| E2 | Mentions of a user or a group, which notify them. | Legacy | `legacy:server/data/mentions.ts` |
| E3 | Notifications, and subscriptions to a document's changes. | Legacy | `legacy:server/data/notifications.ts`, `legacy:server/data/subscriptions.ts` |
| E4 | A personal home: pinned, recently viewed and recently created documents. | Legacy | `legacy:server/data/pins.ts`, `legacy:server/data/recent-views.ts` |

## F. Finding

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| F1 | Full-text search over every document the user may read, across collections and synced repositories. | Legacy | LD-011 |
| F2 | Navigation: the tree, breadcrumbs, the document outline, a command palette, find and replace in a document. | Legacy | `legacy:client/components/CommandPalette.tsx`, legacy commits `0c955950`, `d3c85f31`, `5bbe23bd` |

## G. Integrations and administration

| ID | Capability | Provenance | Origin |
|---|---|---|---|
| G1 | Sync a collection, or one document's subtree, with an external git repository; credentials encrypted at rest, SSH hosts approved by an administrator. | Legacy | LD-015 |
| G2 | An MCP server through which AI agents read and edit what their user may, their edits recorded as theirs. | Owner | CON-003, CON-009, LD-016 |
| G3 | Personal tokens for MCP clients, several per user, each revocable. | Legacy | LD-016 |
| G4 | Administration of members, groups and collections, and of the interface's accent colour (owner, 2026-10-06, OQ-033). | Legacy | `legacy:client/pages/AdminPage.tsx` |
| G5 | Every interface text in Italian and English, English by default. | Owner | CON-007 |
| G6 | A desktop app: one person uses the system alone on their computer with no server (local mode), with what only a team needs left out; the same app holds connections to several servers; a collection made locally is brought onto a server. | Owner | CON-002; owner, 2026-11-26 (task-119) |
