# S2a: permissions and tree

Status: Approved by the owner on 2026-10-07, with the split; in progress. Task: task-60.

The first half of S2 ([implementation-plan.md](implementation-plan.md)): who may do what, and the tree
documents live in. S2 as planned held 30 requirements, more than one slice should; this plan proposes to
split it (below) and covers the first part. The screens follow the agreed prototype
([`docs/design/shell.html`](../design/shell.html), `frontend.md` §6).

**Exit:** in a shared collection, an administrator gives roles to groups and members (reader, writer,
collection administrator) and a collection administrator changes them; a writer builds a tree of documents,
renames, moves and orders them, and narrows a document's permissions; a reader sees the same tree with no
editing control; a document a member may not read never reaches them, by any route; the owner of a personal
collection invites a member, who accepts, and a group, whose members get in at once; every member chooses a
light or dark interface. All of it in the agreed design, in Italian and English.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## The split proposed

| Part | Requirements | Why there |
|---|---|---|
| **S2a**, this plan | FR-A-07 to FR-A-13, FR-A-19, FR-B-03, FR-B-05, FR-B-06, FR-B-15, FR-B-18, FR-F-11, FR-F-12 | Permissions first: every later screen and endpoint depends on them |
| **S2b**, sharing and organising | FR-A-15 to FR-A-18, FR-B-07 to FR-B-10, FR-B-13, FR-B-14, FR-B-20 | Public links, archive and trash, tags, export and import, icons (task-59, the emoji decisions, comes with it) |
| **S3**, gains | FR-B-11, FR-B-12, FR-B-19 | Templates and collection descriptions are written with the editor, which S3 builds |
| **S5**, gains | FR-A-14 | An access request notifies administrators; notifications are S5's |

## Criteria

Closed in S2a:

- Roles and permissions: AC-A-07-1, AC-A-07-2, AC-A-07-3, AC-A-08-1, AC-A-09-1, AC-A-09-2, AC-A-10-1,
  AC-A-12-1, AC-A-13-1; AC-A-11-1 for browsing and AC-A-11-2 for the API (the other ways in close where
  they are built: export in S2b, real time in S3, notifications in S5, search in S6, MCP in S8).
- Invitations: AC-A-19-1 to AC-A-19-4.
- Tree: AC-B-03-1, AC-B-05-1, AC-B-05-2, AC-B-06-1, AC-B-15-1, AC-B-18-1 (task-58).
- Interface: AC-F-11-1, AC-F-11-2, AC-F-12-1.
- Started in S1, closed here: AC-B-01-1 (default permissions; git storage stays for S3), AC-B-04-1
  (read-only folders), AC-D-09-1 (permission changes audited).

Every new endpoint joins the authorisation matrix (NFR-015) with five roles: no session, reader, writer,
collection administrator, administrator. The agent roles join it in S8.

## Steps

Each step is one subtask of task-60 (task-60.1 to task-60.11, in step order) and one branch (`feature/s2a-<n>-<slug>`). "Starts from" is the first failing test;
"Verification" is what closes the step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Component catalogue decision**: Storybook or component tests only (`frontend.md` §7 point 1, owner's question of 2026-10-06), checked at primary sources against Vite 8, Vitest 5 and React 19.3 | (a decision, no code) | `frontend.md` §7 point 1 | The decision proposed with its sources; accepted or rejected by the owner |
| 2 | **Client foundations**: Tailwind CSS over `docs/design/tokens.css`, `lucide-react` (decision-17), the shell from the prototype (sidebar, top bar, account menu), the member's theme kept on the server like the language | A component test of the account menu's theme choice fails; the server refuses an unknown theme | AC-F-12-1 | Every shell part tested in light and dark with axe; the size budget of the build holds |
| 3 | **Permissions data and the access rule**: a `permissions` table (target collection or document, right read, edit or administer, subject every member, a group or a member); effective rights computed through every ancestor, narrowing only | AC-A-09-2: a member a document names, but not its folder, reads it | AC-A-07-1, AC-A-08-1, AC-A-09-2, AC-A-10-1 (editing; commenting closes in S5) | The rule tested on its own with a table of cases; `data-model.md` updated |
| 4 | **Nothing unreadable leaks**: every collection and document route reads through the rule; the readable-documents query; 404 for what cannot be read | AC-A-11-1: a member lists a collection and receives a title they may not read | AC-A-11-1 (browsing), AC-A-11-2 (the API) | The authorisation matrix with the five roles over every route; one query per list, measured on 5,000 documents |
| 5 | **Roles**: assign, change and remove roles in a shared collection; a collection created with its roles; at least one collection administrator, else the system's administrators; the people and groups directory for the search fields | AC-A-07-2: a writer assigns a role | AC-A-07-2, AC-A-07-3, AC-B-01-1 (S2 part), AC-D-09-1 (roles) | Every change audited with its actor; `interfaces.md` updated |
| 6 | **Document permissions**: set or clear a document's own read and edit lists, within its parent's | AC-A-12-1: a reader changes a document's permissions | AC-A-09-1, AC-A-12-1, AC-D-09-1 (documents) | Narrowing enforced on save; inheritance shown as such in the API |
| 7 | **Invitations to a personal collection**: invite a member, who accepts or declines; invite a group, whose members get in at once and lose it on leaving the group at their next sign-in; leave; withdraw | AC-A-19-1: an invited member sees the collection before accepting | AC-A-19-1 to AC-A-19-4 | Never open to every member (refused at the API); notices to the invited member in the interface |
| 8 | **The tree**: documents under documents, at any level where the member writes; rename; move with children, refused into itself; order kept for everyone; links by identifier survive; titles of 1 to 100 characters | AC-B-05-2: a document moved into its own child | AC-B-03-1, AC-B-04-1, AC-B-05-1, AC-B-05-2, AC-B-06-1, AC-B-15-1, AC-B-18-1 | Order kept under concurrent moves (two members, one test); task-58 closed |
| 9 | **Tree and collection screens**: the sidebar tree (React Aria tree, keyboard as in the prototype), the item menu, long titles that scroll or wrap, breadcrumbs, the collection page with "your role" | Component tests of the tree in every state of the prototype | AC-F-11-1, AC-F-11-2 | axe on every state; the keyboard path of the prototype passes in a real browser |
| 10 | **Permission screens**: members and roles, a new collection with its roles, a document's own permissions, invitations sent, received and left; only allowed controls shown | AC-A-13-1: a reader sees an editing control | AC-A-13-1 | axe on every state; Italian and English complete |
| 11 | **End to end and closure**: a reader, a writer, a collection administrator and an administrator through the slice in a real browser; the keyboard and screen-reader walkthrough of NFR-020 | The end-to-end test for a reader opening a document they may not read | NFR-020 walkthrough for S2a | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- **Step 1** proposes the component catalogue decision. Tailwind CSS and Lucide are already decided
  (decision-6, decision-17); their exact versions are checked when installed (decision-9).
- **Order of siblings** (FR-B-06): an integer position per sibling, renumbered on move, is the simplest that
  passes AC-B-06-1; a fractional key is kept for when real-time moves (S3) need it. Decided in step 8, with
  the test that drives it.
- **OQ-035** (deleting a collection) does not block S2a; it belongs with S2b's trash.

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| Effective rights computed per document make lists slow | NFR-001 missed on large trees | Step 4 measures one query per list on 5,000 documents before the screens depend on it |
| A route forgets the rule | A title leaks (FR-A-11) | One read path through the rule, and the authorisation matrix over every route |
| Group membership changes at the provider between sign-ins | A member keeps a group's access until they sign in again | Accepted by FR-A-03 and FR-A-19; the screens say so |
| The prototype's tree behaviour is not React Aria's | Rework in step 9 | React Aria's tree is checked against the prototype's keyboard path at the start of step 9 |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | — (a decision): decision-18 proposed with its sources (registry, Storybook documentation) | Accepted by the owner on 2026-10-07 |
| 2 | Server: `theme.test.ts`, 3 failed (`/api/me` had no `theme`; `PUT /api/me/theme` answered 404). Client: `theme.test.tsx` and the account menu's stories failed to load (`./theme.ts`, `../src/ui/app.css` not found); `api.test.ts` missed `setTheme` | Server: 21 identity tests pass. Client: 105 tests in node, browser and stories, 5 stories of the account menu with axe (a story with a contrast violation was added and failed, then removed); stories pass twice from a cold cache; `make verify`: 24 end-to-end tests, the language one now through the member's menu and a new one for AC-F-12-1. Storybook's static build works with esbuild's install script denied (decision-18 point 4). Deviation from decision-17 point 1, recorded: the product's tokens are `packages/client/src/ui/tokens.css`, since the image build does not see `docs/`; `docs/design/tokens.css` stays as the copy agreed in D. Found: `frontend.md` §5 asks for a size budget that no check holds; the main bundle is 127 kB gzipped (task-61). Also: pnpm re-resolved the Node runtime from 26.10.0 to 26.11.0 on install, so the runtime is now pinned exactly |
| 3 | `rights.test.ts` failed to load (`./rights.ts` not found); `places.test.ts` failed to load (`./places.ts` not found) | 14 tests: the rule over a table of ten cases (collection roles, folders narrowing, a member named below an unreadable folder, editing including reading, a document never widening its parent, collection and system administrators, personal collections), and its data loaded in two queries whatever the depth; the database refuses an administrator role on a document. A collection administrator reads and edits every document of their collection, narrowed ones included (owner, 2026-10-07). AC-A-09-1 (refusing a widening setting) moves to step 6, where settings are saved |
| 4 | `no-leaks.test.ts`, 4 of 4 failed: under S1's rule a shared collection was the administrators' only, so the reader saw no list (404), the writer could not read "Secret" and the collection administrator could not create | 4 tests: the reader's list shows "Open" only, the writer's, the collection administrator's and the administrator's show both; a member with no role does not see the collection; "Secret" answers 404 to the reader, with nothing of it in the body; the matrix of four routes by five roles (reader, writer, collection administrator, administrator, a member with no role). 89 server tests pass, S1's included unchanged. Measured once, not kept as a test: a top level of 5,000 documents, a third narrowed away from the member, listed with the collections in three queries, median 6.4 ms and worst 9.2 ms over 20 runs (3,300 shown). Evidence rows 1 to 3 had not reached this table, though their tasks said so; written here (L-014) |
| 5 | `roles.test.ts`, 7 of 7 failed: the roles, name and directory routes did not exist (`expected 404 to be 403`) | 7 tests: a writer is refused assigning roles and renaming, a collection administrator does both and each change is audited with its actor; with the only collection administrator removed a writer is still refused and a system administrator is not; a shared collection created with its roles appears for the members they allow, and a writer cannot create one; roles whose audit entry cannot be written stay as they were; a role naming no member, and roles on a personal collection, are refused; the directory finds members by name or e-mail address and groups by name; the matrix of three routes by five roles. The roles are replaced as a whole set in one change. Whoever reads a collection lists its roles, as in Notion, and the directory shows members' e-mail addresses (owner, 2026-10-07; the agent had proposed administrators only and names only). 96 server tests pass; the no-leaks setup moved to `test/team.ts` for both suites |
| 6 | `document-permissions.test.ts`, 6 of 6 failed: the routes did not exist (`expected 404 to be 403`) | 6 tests: a reader cannot change a document's permissions and a writer can, after which the reader no longer opens it; letting staff edit where the collection lets them only read is refused, as is letting staff read under a document only editors read; a document that sets nothing answers that it inherits (`null`), one that narrows lists its subjects; a list naming no member is refused; permissions whose audit entry cannot be written stay as they were; the matrix of two routes by five roles. The parent's rule is asked as each named subject (a member as the groups of their last sign-in), so a setting cannot give more than the parent gives. Whoever reads a document lists its permissions, as for a collection's roles. Known ceiling, marked in the code: a system administrator named on a document is judged without their administrator group. 102 server tests pass |
| 7 | `invitations.test.ts`, 7 of 7 failed: the routes did not exist (`expected 404 to be 201`) | 7 server tests: an invited member sees nothing before accepting, then reads and cannot create, until the owner withdraws; a declined invitation is gone for both; a group's members, and one who joins it later, see the collection at once, and one who leaves it no longer does while the others still do; leaving the group at the provider ends group access from the next sign-in, an invitation by name stays; no way to open a personal collection to every member (invitation, roles, document permissions); an invitation whose audit entry cannot be written is not made; the matrix of three routes, the owner last. One story with axe: the pending invitations on the home page, accepted and declined. The rule takes a personal collection's grants from its invitations, each but for the members who left through it; the collection list finds them in the same one query. The step's first failing test was written as "reads before accepting"; AC-A-19-1 says the opposite, and the test follows the criterion. 109 server tests, 145 in all |
| 8 | `tree.test.ts`, 10 of 10 failed: the routes did not exist (`expected [] to deeply equal [ 'Child' ]`, `expected 404 to be 403`); the interface's two AC-B-18-1 tests failed (no counter, a 101-character title sent) | 10 server tests: a child is listed under its parent, which still opens; creating under a document one may only read is refused; a folder moves with its children, never into itself or its child, nor into another collection; moving into a document one may only read is refused; an order C, A, B set by an editor is what a reader sees; three moves at once by two members leave the four children numbered 0 to 3, each once; a link still opens after a rename and a move; a 101-character title is refused with `limit: 100` in the violation, one of 100 kept with its spaces removed; the matrix of four routes by five roles. 2 interface tests: the field says "15 characters left" at 85, nothing at 80; an empty title is refused without the limit, one of 101 with "At most 100 characters.", one of 100 is sent. Found on the way: with native validation the field updated its validity on commit, after the click that saved, so a corrected title needed two clicks; the field now checks as the member types. The limit lives in `@homelab/contract/limits`, so the client does not load Zod for it. task-58 closed. 157 tests in all |
| 9 | `browse.test.ts`, 3 of 3 failed (no `hasChildren`, `editable`, `role` or `ancestors` in the answers); `titles.test.ts`, 2 of 2 (no `titles` in `/api/me`); the tree's stories failed before the component existed | Server: lists say which items hold documents the member may read (one more query per list) and which they may edit; the collection list gives the member's role; a document gives its ancestors and whether it is editable; the wrapped-titles choice is kept across sign-ins. Interface: the sidebar's two trees (React Aria `Tree`, children loaded as they are opened), the item menu with only what the member may do, title dialogs, breadcrumbs, "your role" and new documents offered to writers only; 7 tree stories with axe: the prototype's keyboard path (arrows, Right opens, Left closes, Enter opens, Shift+F10 menu), the menu, a reader offered nothing, a long title cut and scrolled when focused, wrapped titles; the member's menu offers wrapping. The risk check of the plan passed at the start: React Aria's tree follows the prototype's keyboard; Shift+F10 needed a listener on the tree, since a row passes no key handler. Found and fixed: Tailwind's Vite plugin was never registered (task-62, L-015), so no utility class had any effect, in the product or the stories; with it, the S1 form's radios had no visible mark and their field took the click, now styled. React Aria's own words (such as "Expand") followed the browser's language, not the member's; they now follow the member's. Left for later, by intent: the phone drawer (the sidebar stacks above the page below 768 px), renaming a collection from the tree (with step 10's collection settings), and a collection's arrow, shown even when it is empty. 171 tests and 24 end-to-end |
| 10 | The access stories and tests failed before their views existed (`./access-dialogs.tsx` not found); the member's-menu check of a chosen theme failed against the code as it was (the chosen and the other theme had the same background) | One pattern of the prototype for every access screen: who has access, and adding someone found in the directory by name or e-mail address. A shared collection's people (roles saved at once; a reader sees the list and no control), a new shared collection with its roles, a document's own read and edit lists (as the level above, or only these; an empty narrowed list asked for; a setting wider than its parent explained), a personal collection's invitations (sent, waiting, accepted, a group's at once; withdraw), leaving a collection one was given; the Permissions button only for who may edit (AC-A-13-1). 5 stories with axe and 4 browser tests; English and Italian complete. Found by looking at the screens (L-015): no React Aria state was ever styled, since Tailwind has no `selected:` variant without React Aria's plugin, so the chosen theme, the radios and the switch looked the same chosen or not; now styled through data attributes, the rule written in `frontend.md`, and the member's-menu story fails without it. 179 tests and 24 end-to-end |
