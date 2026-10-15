# S4: history and audit

Status: Done, 2026-10-15 (approved by the owner 2026-10-14, with the four proposals as written; the audit's retention and the audit page settled by the owner 2026-10-15). Task: task-91. Open from it, as tasks: task-93 (Chromium's ERR_NO_BUFFER_SPACE, once), task-94 (a WebKit click past sign-out, once), task-95 (Read-only told to an editor while a document opens, fixed 2026-10-15 after S4); earlier: task-87, task-88, task-90; left for their slices: an agent's versions and entries (S8), access requests' entries (S5), git sync's and SSH hosts' (S9), administration's other panels (S9); the history read past its newest 200 versions when a document has more.

The fourth slice of [implementation-plan.md](implementation-plan.md): a document's versions, recorded since S3a
(FR-D-01, FR-D-02) and, in a git collection, committed since S3b, become something a member reads: the list of
versions with their authors, the difference between any two, and a restore that is itself a new version. The
audit, written since S1, becomes something an administrator reads, filters and exports, and is kept for the
time the operator sets. Every step that changes how the interface looks updates its stories and republishes the
review catalogue (`frontend.md`).

**Exit:** whoever reads a document opens its history, sees each version's number, date and authors (members,
an agent with its member from S8, or whoever changed it outside a git collection), compares any two versions or
one with the current text and sees the words added and removed; an editor restores a version, recorded as a new
version, every later one kept, in a git collection as a commit; the history holds every version after renames
and moves, in both storages; an administrator views the audit, filters it by actor, document, action and dates,
and exports it; audit entries older than the configured retention are gone, none other; all of it in the
agreed design, in Italian and English, by keyboard, at 360 px.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What the owner decides before the plan

The research for this plan (FR-D-01 to FR-D-11 and their criteria, decision-3, decision-25, the prototype's
history dialog, the audit as written since S1) found four points only the owner can settle. Each has a proposal.

| Question | Proposal | What it changes |
|---|---|---|
| Where a git document's history is read from. Decision-3 makes a git collection's files and commits its source of truth; since S3b every version is also a row of `versions` (its editor's JSON, its authors, an outside author), and a commit is made from it | **From `versions`, in both storages**: one way to read, lossless (the editor's JSON, not markdown read back), outside changes included as versions, and a rename or a move changes nothing (AC-D-06-1). The commits stay the repository's own history, readable with git. A database lost is restored from its backup (NFR-031), not rebuilt from the commits | A sentence in data-model.md (`versions`); no decision |
| What "the difference" shows. AC-D-04-1 says lines added and removed; the agreed prototype shows the words added and removed inside each paragraph, a removed paragraph struck through | **Words, as the prototype**: blocks compared first, then the words of a block changed, with the merge editor's word difference (S3b step 10b); AC-D-04-1 reworded to words | AC-D-04-1 (step 1) |
| How long the audit is kept. FR-D-10: a configured time, forever by default; the audit is append-only by triggers (decision-3) | **A setting** (`HOMELAB_AUDIT_RETENTION_DAYS`, empty for forever); once a day the server removes the entries older than it, the only removal the triggers let through (an entry older than the retention the server was started with); no one, an administrator included, removes any other | A criterion for FR-D-10 (step 1); a migration |
| The audit's export format (FR-D-11) | **CSV**, one entry a line, the filters applied, opened by a spreadsheet; JSON lines can follow if a tool asks | A criterion for FR-D-11 (step 1) |

## Criteria

Closed in S4: AC-D-03-1, AC-D-04-1 (reworded), AC-D-05-1, AC-D-06-1, AC-D-07-1 (every action of FR-D-07 that
exists by S4), AC-D-11-1, and the criteria step 1 adds (the audit's retention and export).

Already closed: AC-D-01-2, AC-D-01-3, AC-D-02-1 (S3a, S3b), AC-D-08-1, AC-D-09-1, AC-D-10-1 (S1 onwards).
Left for later, each by its slice: AC-D-01-1's agent (S8); the audit entries of access requests (S5), of MCP
tokens (S8), of git sync and SSH hosts (S9), each written when its action arrives.

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a.

## Steps

Each step is one subtask of task-91 and one branch (`feature/s4-<n>-<slug>`). "Starts from" is the first
failing test; "Verification" is what closes the step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first** (AGENTS.md §8), as the owner settles them above: AC-D-04-1 to words; a criterion for the audit's retention (FR-D-10) and one for its export (FR-D-11); `versions` described in data-model.md as the history of both storages | (documents) | — | Approved by the owner; `tools/doclint.py trace` |
| 2 | **The history read**: `GET /api/documents/{id}/versions` (each version's number, date, authors as names, an agent with its member, an outside author; restored from which, if so) and `GET /api/versions/{id}` (its content), for whoever reads the document; numbering by date, a restore remembered (`versions.restored_from`, a migration) | `history.test.ts`: a reader lists the versions of a document and opens one; an outsider is refused | AC-D-03-1 (reading) | The matrix |
| 3 | **The difference**: a pure function in `editor-schema`, two versions' blocks compared, then the words of a block changed (the merge editor's word difference), a block added or removed whole | `diff.test.ts`: three versions, the first and the third compared, the words added and removed | (engine of AC-D-04-1) | Property-style: a version compared with itself shows nothing changed |
| 4 | **Restore**: `POST /api/versions/{id}/restore` for an editor of the document, outside the trash; the version's content made the document's (open: one Yjs change everyone sees; stored: its state), recorded as a new version restored from it, in a git collection committed (`Restore: <title> (version <n>)`); audited | `history.test.ts` AC-D-05-1: versions 1, 2 and 3, version 1 restored, the history 1 to 4; a reader's restore refused | AC-D-05-1, AC-D-03-1 | The repository's log after a restore in a git collection |
| 5 | **The history follows the document, and every version is audited**: a rename and a move in both storages keep every version; each version recorded writes an audit entry (`document.version`, its first author as actor, or the outside author), as does a collection's export (`collection.export`); one test walks every action of FR-D-07 that exists | `history.test.ts` AC-D-06-1; `audit.test.ts` AC-D-07-1 | AC-D-06-1, AC-D-07-1 | The audit read after the walk: one entry per action |
| 6 | **The history dialog** as the prototype: the versions with number, author and date, an agent marked; compare one with another or the current; the words added and removed; restore with its question for an editor, the note for a reader; by keyboard, at 360 px | Stories of each state (reader, editor, a restore asked, done, failed) | AC-D-03-1, AC-D-04-1, AC-D-05-1 (interface) | Stories with axe; the catalogue republished |
| 7 | **The audit read and exported**: `GET /api/audit` for administrators, filtered by actor (member or agent), document, action and dates, a page at a time; `GET /api/audit/export` streaming CSV with the same filters; audited themselves | `audit.test.ts` AC-D-11-1: entries of two members and an agent, filtered by the agent and a range; a member refused | AC-D-11-1 | The matrix |
| 8 | **The audit's retention**: the setting; the daily removal of older entries; the triggers changed (a migration) to let that removal through and nothing else | `audit.test.ts`: entries older and newer than the retention, the removal run, only the older gone; any other removal still refused | The retention criterion, AC-D-10-1 kept | The triggers tried directly with SQL |
| 9 | **The audit page**: designed first after the prototype's administration pages (no audit screen there yet), shown to the owner in the catalogue, then built: filters, the entries, the next page, export | Stories of each state (empty, filtered, many pages, refused) | AC-D-11-1 (interface) | The owner's word on the design; stories with axe; the catalogue republished |
| 10 | **End to end and closure**: a document edited by two members, its history compared and a version restored by keyboard, in a database and a git collection; an administrator filtering and exporting the audit; desktop and 360 px; the plan closed | The end-to-end test of the exit | The exit's criteria end to end | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- No new library: the difference reuses `node-diff3` (decision-25), CSV is written by hand (a few lines, quoted
  as RFC 4180 says), the daily job uses the server's own timer as the attachment sweep does.
- The four points above are the owner's; step 1 writes them into the requirements before any code.
- Still open, outside S4: task-87 (front matter changed outside), task-88, task-90; OQ-034, OQ-035.

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| A long history (a version every 5 minutes for months) | The list and the difference slow | Versions listed a page at a time, contents read one at a time; the difference of two versions only |
| A restore while others type | Their words lost or doubled | The restore applied to the live document as one Yjs change (as an outside change is, S3b), merged with what is typed |
| The audit grows without end (retention forever by default) | Its page and export slow | Read a page at a time with an index on time; export streamed |
| Changing the audit's triggers | An entry removed that should stay | The triggers tried directly in the test; the removal allowed only by age, against the retention the server started with |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | — (documents) | FR-D-04 (words added and removed, a paragraph whole), FR-D-10 (the daily removal of entries older than the retention, no other), FR-D-11 (the export as CSV) changed; AC-D-04-1 reworded, AC-D-10-2 and AC-D-11-2 added; `versions` in data-model.md as the history of both storages; approved by the owner on 2026-10-14 |
| 2 | `history.test.ts`: the history and a version answered 404 (no routes) | `GET /api/documents/{id}/versions` (newest first, a page before a number, each numbered from the first, authors named in the order of their first change, an outside author, the version restored from) and `GET /api/versions/{id}` (its content), for whoever reads the document, a version of a document the member may not read not existing for them; the contract in `@homelab/contract/history`; `versions.restored_from` (migration 0025) for step 4. Tests: a reader's list and a version opened; every role, and a hidden document's version refused to a reader |
| 3 | `diff.test.ts`: the module did not exist | `documentChanges(before, after)` in `packages/editor-schema/src/diff.ts`: top-level blocks compared by their JSON with `node-diff3`'s two-way difference; blocks changed in place paired one to one and, of the same kind, compared by their words (the merge editor's `wordChanges`), of another kind removed then added; the blocks left over added or removed whole. Tests: the first and the third of three versions (words added, a paragraph removed, one added, one the same); a version compared with itself, 100 made at random, nothing changed |
| 4 | `history.test.ts` AC-D-05-1: the restore answered 404 (no route) | `POST /api/versions/{id}/restore` for an editor outside the trash (a reader 403, an outsider 404): what was typed since the last version kept as one, the restore recorded as a new version by the member with `restored_from` and its audit entry (`version.restore`) in one transaction before the document changes (FR-D-09), then applied as one Yjs change everyone sees, or to the stored state; in a git collection a commit `Restore: <title> (version <n>)`. Tests: version 1 of three restored, the history 1 to 4; every role and the trash; a document open in real time; the repository's log after a restore in a git collection |
| 5 | `audit-walk.test.ts` AC-D-07-1: of every action of FR-D-07 that exists, `document.version` and `collection.export` left no entry. AC-D-06-1 passed before any change (versions belong to the document's identifier): a characterisation, no RED | Each version recorded writes `document.version` in its transaction, its first author the actor, or, for a change from outside a git collection's files, the member whose action brought it in (a deviation from the plan, which named the outside author: the audit's actor is a member, FR-D-08); a collection's export writes `collection.export`. Tests: one walk through every action, one entry each; the history after a rename and a move in both storages, the file moved with it; the outside change's entry by the member who brought it in (failing without the change) |
| 6 | `history.stories.tsx`: the view did not exist (the stories failed to import it) | `HistoryDialog` (`views/history.tsx`) as the prototype: the versions newest first with number, authors (an agent marked) or who changed it outside, date and the version a restore came from; any two compared, the words added and removed, a block whole; restore asked, its question focused, then said as the new version, or its failure; a reader's note; the versions above the difference below 900 px. `DocumentHistory` (`shell/document-history.tsx`) on every document page: the versions read when it opens (the newest 200), the two compared read one at a time and their difference made in the browser with `documentChanges`. Stories with axe: a reader, choosing, the question, the current version, done, failed, loading, empty, Italian |
| 7 | `audit-read.test.ts`: the audit and its export answered 404 (no routes) | `GET /api/audit` and `GET /api/audit/export` for administrators (403 for everyone else): filtered by member, agent, document, action and dates, newest first by the entry's number, a page at a time with `next`; the CSV in RFC 4180, streamed 500 entries at a time, a value starting with `=`, `+`, `-`, `@`, a tab or a carriage return written as text (OWASP's CSV injection advice, beyond the plan); both audited. The contract in `@homelab/contract/audit`. Tests: the agent and a range; a member, a document, an action; pages; every role; the reading audited; the CSV's lines and quoting; a formula written as text |
| 8 | `audit.test.ts`: the removal and the setting did not exist (4 tests and the configuration's failed); an INSERT OR REPLACE of an entry went through (task-91.11, a defect found by the research) | The owner's choices after research (2026-10-15): a gate, `audit_purge`, one row whose cutoff is set only while the daily removal runs, in one transaction; the delete trigger lets through only an entry older than it; a new insert trigger refuses an existing id, closing REPLACE; `HOMELAB_AUDIT_RETENTION_DAYS` at least 30 (FR-D-10 and AC-D-10-2 changed first), unset forever; the removal at start and every 24 hours. Tests, the triggers tried directly with SQL: REPLACE refused; 40 days gone and 20 kept; none set, all kept; outside the removal nothing deleted, even with the gate opened by hand; the server removing at start (failing without the timer); the setting's bounds |
| 9 | `audit.stories.tsx`: the view did not exist; `audit-read.test.ts`: an entry's target had no name | Designed after the prototype's administration (its tables, its notice for others) and approved by the owner in the catalogue (2026-10-15), then built: `AuditPage` (`views/audit.tsx`), the first panel of the administration S9 completes, with filters by who (the directory as a name is typed), agent, action (36 in words), dates (the member's own days) and a document from its row, each removable, the entries in a table scrolled sideways at 360 px, older ones on request, the CSV with the same filters, and the notice for whoever is not an administrator; `/admin/audit` (a container with TanStack's infinite query), linked from the account menu for administrators. The server names each target while it exists, never what a personal collection holds (FR-B-16, beyond the plan). Stories with axe: entries, choosing, filtered, who, many pages, empty, loading, refused, Italian; the menu's link for administrators only |
| 10 | `s4-exit.spec.ts`: on Chromium, the writer's words in a git document lost (the bar said Read-only until the ticket came, task-95); on Firefox and WebKit, Escape did not close the history after a restore (focus had fallen out of the dialog with the question's button); on Chromium, the CSV never downloaded (the account menu stayed open over the audit page, its links never closing it) | The exit end to end, on all six projects, in a database and a git collection: a writer writes and leaves, the administrator adds and leaves, two versions; the writer opens the history by keyboard, sees both with their authors and the words added, restores the first by keyboard after its question, every later version kept, and the text is the first again; the administrator finds the restore in the audit by its action and day and exports it, one line, nothing else. Fixed on the way, each with its failing assertion first: focus moved to the restore's message (as the prototype does); the account menu closed when one of its links is chosen. The exit test waits for Saved before typing; task-95 holds the Read-only defect. `make verify` passed |
