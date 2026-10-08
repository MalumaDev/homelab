# S2b: sharing and organising

Status: Approved by the owner, 2026-10-08, with the share links on one page from the member's menu. Task: task-70.

The second half of S2 ([implementation-plan.md](implementation-plan.md)), as split in
[s2a-permissions-tree.md](s2a-permissions-tree.md): public share links, archive and trash, tags, export and
import, icons; and each member's own order of the collections in their sidebar (FR-B-22, owner,
2026-10-08), and dragging collections and documents by a handle (FR-B-22, FR-B-23, owner, 2026-10-08). It starts with the sidebar drawer at phone width (task-65), left open by S2a, so every new
screen of this slice is built and tested in the final shell. Every step that changes how the interface
looks updates its stories and republishes the review catalogue (`frontend.md`, owner, 2026-10-08). The screens follow the agreed prototype
([`docs/design/shell.html`](../design/shell.html)) and [DESIGN.md](../../DESIGN.md).

**Exit:** at 360 px the trees open in a drawer; each member puts their collections in their own order, dragging them by a handle if they like; an editor drags documents by a handle, a move to another parent confirmed first; an editor shares a document by a public link, which anyone
opens without signing in and which is revoked by them, a collection administrator or an administrator; each
member lists the links they may see; an editor archives a document, trashes it with its children, restores
it, and deletes it from the trash for good, its link with it; an editor tags documents, each tag in the
same colour everywhere; an editor gives a document an icon, a collection administrator a collection,
found among every Lucide icon by its English name; a member exports a collection they read and imports the archive into
one where they edit. All of it in the agreed design, in Italian and English.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## Criteria

Closed in S2b:

- Share links: AC-A-15-1, AC-A-15-2, AC-A-16-1, AC-A-16-2, AC-A-17-1, AC-A-18-1, AC-A-18-2.
- Lifecycle: AC-B-07-1, AC-B-07-2, AC-B-08-2, AC-B-09-1; AC-B-08-1 for the link and export (history
  closes in S3, search in S6).
- Tags: AC-B-10-1, AC-B-10-2.
- Export and import: AC-B-13-1, AC-B-14-1, AC-B-14-2, AC-B-14-3 (decision-19, NFR-017); AC-A-11-1 for export.
- Icons: AC-B-20-1, AC-B-20-2; AC-C-15-1 for titles and names (decision-20: Twemoji everywhere).
- Interface: task-65's criterion (the drawer at 360 px); AC-B-22-1, AC-B-22-2 (each member's order of collections); AC-B-23-1, AC-B-23-2 (dragging documents).

Every new endpoint joins the authorisation matrix (NFR-015) with the five roles of S2a; the public link's
route joins it with no session as its only role that reads.

## Steps

Each step is one subtask of task-70 (steps 1 to 7 are task-70.1 to task-70.7; step 8, added after approval, is
task-70.13; steps 9 to 13 are task-70.8 to task-70.12) and one branch
(`feature/s2b-<n>-<slug>`). "Starts from" is the first failing test; "Verification" is what closes the step besides
`make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **The sidebar drawer** (task-65): below 900 px a menu button in the top bar opens the trees in a drawer, as in the prototype; focus stays inside while open, Escape and choosing a document close it, focus returns to the button | A component test at 360 px: the trees are not shown until the menu button is pressed | task-65 | axe on the drawer open and closed; the S1 and S2a end-to-end tests at 360 px go through the drawer |
| 2 | **Each member's order of collections** (FR-B-22): the member moves a collection up or down in either tree from its item menu, as documents, or drags it by its handle; a press anywhere else on the row drags nothing; the order is kept for them alone, collections they have not placed after the others; the order inside a collection stays shared (FR-B-06) | AC-B-22-1: one member's new order shows in another's sidebar | AC-B-22-1, AC-B-22-2 | Keyboard move as in the tree's documents; `data-model.md` and `interfaces.md` updated |
| 3 | **Archive decision**: the export archive's format (a zip of markdown files with front matter, as the legacy project, `legacy:server/routes/api.ts:553-570`) and the libraries that write and read the zip and the front matter, checked at primary sources (L-002); the front matter's fields are the ones git collections will use (FR-B-02, S3) | (a decision, no code) | Step 12 unblocked | The decision proposed with its sources; accepted or rejected by the owner |
| 4 | **Emoji decision** (task-59): the open emoji set and its names in Italian and English (Twemoji and emojibase-data, as compared in the design iteration), checked again at primary sources | (a decision, no code) | task-59; step 11's emoji tab unblocked | The decision proposed with its sources; accepted or rejected by the owner |
| 5 | **Share links**: create (one per document, the same on asking again), open without a session at `/s/<token>` (title and content only), count views, revoke, list by who may see them; a token of 160 random bits, kept so the same link can be given again | AC-A-15-1: an editor asks twice and gets two links | AC-A-15-1, AC-A-15-2, AC-A-16-1 (server), AC-A-16-2, AC-A-17-1, AC-A-18-1, AC-A-18-2 | The matrix over every route; the public route rate limited per address (NFR-012); creation and revocation audited; `interfaces.md` and `data-model.md` updated |
| 6 | **Archive, trash, delete**: a status on each document; archive, trash and restore a document with its children; delete for good from the trash only, its link and versions with it; archived and trashed lists by what the member may read | AC-B-09-1: a trashed folder's child is still in the tree | AC-B-07-1, AC-B-07-2, AC-B-08-2, AC-B-09-1, AC-B-08-1 (link) | Every change audited; a trashed document is out of every list, route and link; one query per list |
| 7 | **Sharing and lifecycle screens**: the share dialog (create, copy, revoke), the public page outside the shell, the share links list; archive and trash in the item menu, the archived and trashed lists with restore, delete for good with its red confirmation | AC-A-16-1 in a real browser: the public page shows an editing control or the sidebar | AC-A-16-1 (page) | axe on every state; only allowed controls shown (AC-A-13-1 kept); Italian and English complete |
| 8 | **Dragging documents** (FR-B-23, task-70.13): a handle on each row an editor may move, shown on hover and focus; dropped between siblings it reorders, onto a document or the top level it asks first, naming the destination; a press anywhere else on the row drags nothing; the item menu's moves stay | AC-B-23-1: a document dropped onto another moves without a confirmation | AC-B-23-1, AC-B-23-2 | Keyboard drag through the handle; axe on the confirmation; the end-to-end drag by mouse in a real browser |
| 9 | **Tags**: add and remove free short tags on a document; the tags in use among what the member may read; a colour per tag, from its name among eight hues until an editor changes it; eight hue tokens added to `tokens.css`, light and dark, each meeting AA as text on its own tint | AC-B-10-1: a member lists a tag that is only on a document they may not read | AC-B-10-1, AC-B-10-2 | The hue pairs measured with the WCAG formula; `DESIGN.md` updated; changes audited |
| 10 | **Icons**: an icon on a document (editors) and on a collection (its administrators, a personal collection's owner): a product icon with no colour or one of the eight hues, or none (page, or folder with children); shown in the tree, lists and the page title; every emoji in a title or a name drawn as its Twemoji image (FR-C-15, decision-20) | AC-B-20-1: a reader is offered the control to change an icon | AC-B-20-1, AC-C-15-1 (titles and names) | The matrix over the new routes; the icon kept with the document's other metadata |
| 11 | **The icon picker**: every Lucide icon found by its English name or keywords, loaded only when the picker opens; the emoji tab when an administrator turns emoji on (off by default), drawn from the set decided in step 4, with its attribution | AC-B-20-2: searching "rocket" finds nothing | AC-B-20-2 | axe on the picker; keyboard as in the prototype; the setting audited |
| 12 | **Export and import**: a collection exported as the archive decided in step 3, only what the member reads and nothing from the trash; imported where the member edits, each skipped file reported | AC-B-13-1: the export holds a document the member may not read | AC-B-13-1, AC-B-14-1, AC-B-14-2, AC-B-14-3, AC-A-11-1 (export), AC-B-08-1 (export) | An archive with `..` in a name, an absolute path, too many files or too many bytes is refused before anything is written; import rate limited (NFR-012) and audited |
| 13 | **End to end and closure**: an editor, a reader and someone with no session through the slice in a real browser, desktop and 360 px; the keyboard walkthrough of NFR-020 for S2b | The end-to-end test for a revoked link opened without a session | NFR-020 keyboard walkthrough for S2b | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- **Steps 3 and 4** propose the two decisions this slice needs, one at a time (AGENTS.md §11.2). Step 3 comes
  early so the owner can weigh it while steps 5 to 11 are built.
- **Which product icons** (FR-B-20): every Lucide icon, searched by its English name and keywords (owner,
  2026-10-08, FR-B-20 changed). Italian keywords may come later, as a task of their own; emoji names stay in
  the member's language, as the emoji data carries them.
- **Where the share links list lives** (FR-A-18): one "Share links" page from the member's menu, showing each
  member what they may see: their own, those of collections they administer, every link for administrators
  (owner, 2026-10-08, with the plan).
- **Archived documents in an export**: FR-B-13 excludes the trash only, so archived documents are
  exported with their status in the front matter, and imported as archived.
- **OQ-035** (deleting a collection) stays open: S2b deletes documents, not collections. If the owner wants
  collections deleted in S2b, it becomes a requirement first (AGENTS.md §8) and a step after step 6.

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| A public route reads more than the one document | A child, comment or narrowed document leaks without a session (FR-A-16) | The public route reads by token through one query that returns the title and content only; the matrix checks it with no session |
| A trashed document still reachable by one way in | FR-B-07 missed; a deleted document's link still opens | Status checked in the one read path through the access rule (S2a step 4), not per route |
| A document dropped by accident in another folder | It takes that folder's permissions, readers lose or gain it | Drag only from the handle; a move to another parent confirmed first, naming it (FR-B-23) |
| An import archive escapes its collection or exhausts the server | Files written outside the tree, or the server stops | Names, counts and sizes checked before anything is written (step 12); rate limited |
| Hue tokens that pass AA in light fail in dark | NFR-020 missed on tags and icons | Each pair measured in both themes in step 9 before screens use them |
| Every Lucide icon in the client | The bundle grows by the whole icon set; the size budget (task-61) missed | The picker's icons are a separate chunk loaded when it opens; the tree draws only the icons in use |
| The emoji set's licence asks for attribution the screens forget | A licence breached | The attribution is part of step 11's criterion and its story |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | `nav-drawer.stories.tsx` failed to load (`./nav-drawer.tsx` not found); with the shell changed, `s2a.spec.ts` at 360 px timed out focusing the shared tree, now in the closed drawer | 5 stories with axe: beside the page from 900 px; below, a menu button (`aria-expanded`) opens the trees in a React Aria modal from the left, focus kept inside, Escape and the scrim close it and focus returns to the button; Italian. The shell closes the drawer when the page changes. `s2a.spec.ts` opens the drawer below 900 px, with axe on it open, deciding by the viewport's width (checking the button's visibility raced the reload on WebKit). The slide-in is 180 ms and none under reduced motion; `DESIGN.md` and its sidecar updated. Found: the design hook's cache `.impeccable/hook.cache.json` failed the format check, now ignored by git. 188 tests and 36 end-to-end |
| 2 | `collection-order.test.ts`, 4 of 4 failed (the list stayed by name: `expected [ 'Alpha', 'Beta', 'Team' ] to deeply equal [ 'Team', 'Alpha', 'Beta' ]`; the route answered 404); `tree-data.test.ts` and `api.test.ts` failed (no helper, a collection not movable, no `orderCollections`). After the owner asked for dragging: the drag story failed (no handle), `e2e/s2b.spec.ts` failed on every browser, and with the whole order sent on each move, two moves at once undid each other (seen on WebKit); `collection-order.test.ts` failed on a collection added later and on a move into the other tree | Server: 7 tests: one member puts the last collection first and the other still sees theirs by name; a move names the collections moved, a target and before or after, and is applied to the member's order as it is, read and written in one transaction, so two moves from two tabs, or sent at the same moment, both stay; a collection added later comes after the placed ones; a collection the member may not read is refused as one that does not exist, a repeated one and a move into the other tree with 400; no session, 401. A `collection_order` table read in the same one query as the list; not audited, a preference like the theme; the move helper shared from `@homelab/contract/order`. Client: every member moves a collection up or down from its item menu, readers too, or drags it by a grip shown on hover and focus; a press anywhere else on the row drags nothing (React Aria's drag button for the keyboard, a plain grip for the mouse, since WebKit starts no drag from inside a button; written in `frontend.md`); stories for a reader offered only the moves and for the keyboard drag; `e2e/s2b.spec.ts` drags by the row and by the grip on every browser and size, 30 of 30 over five repeats. `interfaces.md`, `data-model.md`, `DESIGN.md` updated. 200 tests and 42 end-to-end |
| 3 | — (a decision): decision-19 proposed with its sources (npm registry, the libraries' READMEs); the owner asked for a deeper check on exports and imports above 500 MB, added to its Context with sources (the ZIP specification, the proxies' and Fastify's documentation, OSV advisories, OWASP) and the proposal corrected: exports unlimited, imports streamed to a temporary file with a size setting and whole-archive checks | Accepted by the owner on 2026-10-08; NFR-017 and AC-B-14-3 added first |
| 4 | — (a decision): decision-20 proposed with its sources (the sets' repositories and licences, caniuse on COLRv1, the npm registry for the names) | Accepted by the owner on 2026-10-08 with Twemoji everywhere: FR-C-15 and AC-C-15-1 added first, assigned to S2b (titles and names), S3 (the editor, the share link's page) and S5 (comments) |
| 5 | `shares.test.ts`, 11 of 12 failed: the routes did not exist (`expected 404 to be 200`; the one that passed expects 404 for a document the member may not read) | 12 tests: an editor asking twice gets the same link, a reader is refused; without a session a link shows `{ title, body }` and nothing else; 20 tokens of 192 bits, all different; a revoked or unknown link answers `share_gone` with nothing of the document, and asking again makes a new link; an editor, a collection administrator or an administrator revokes, a reader is refused and a member who cannot read the document is told it does not exist; each member lists the links they made with document, date and views, an administrator all of shared collections, a collection administrator only those of theirs; creation and revocation audited without the token; the token never in the logs, which show the address with `…` instead; opens counted, and refused past `HOMELAB_SHARE_LIMIT` a minute per address (NFR-012 now names share links); the matrix of the routes by six roles. A deleted document's links go with it (step 6 relies on it). OQ-036 opened: whether administrators see the links of personal collections; built as: not, but for the links they made. Also: the drag test of step 2 failed about 2 runs in 30 on WebKit under load (a drop high on a row placed after it, the move sent and accepted); after three attempts, skipped on WebKit by the owner's choice, task-71 to check on a real Safari; it now drags the first collection below the second. 212 tests and 40 end-to-end, 2 skipped (the drag on WebKit) |
| 6 | `lifecycle.test.ts`, 9 of 9 failed: the routes did not exist (`expected 404 to be 204`) | 9 tests: a trashed document leaves the tree and is in the trash list, and restored is back in its place; an archived one is in the archive list of those who may read it only; a trashed folder takes its children with it and brings them back; a document not in the trash is not deleted (409); deleted from the trash, it, its children and its link are gone; a link to a trashed document says the share no longer exists until it is restored; a reader is refused every change and a member who cannot read the document is told it does not exist; every change audited; the matrix by six roles. The status is set on the document moved only, so its children follow and come back with it; a document's page still opens in the trash and says so, as the prototype's notice with Restore and Delete permanently (the plan's "out of every route" read as out of every list and link). The archived and trashed lists judge every document in one pass (the owner asked for it): `placesOf` loads the chains of all of them and their grants in two queries, one more per personal collection among them, and `placeOf` is now that for one document; measured once, not kept as a test: 100 archived among 500 documents in chains of five, listed for a reader in 3.3 ms median and 6.6 ms worst over 10 runs. Left: creating, renaming or moving under a trashed document is not refused yet (task-72). 221 tests and 40 end-to-end, 2 skipped |
