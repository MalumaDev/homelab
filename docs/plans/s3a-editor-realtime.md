# S3a: the editor and real time

Status: Approved by the owner, 2026-10-08, with the split into S3a and S3b. Task: task-74.

The first half of S3 ([implementation-plan.md](implementation-plan.md)): writing together in real time with
the full editor, in database collections, with attachments, versions recorded; and the templates and
collection descriptions moved here from S2 ([s2a-permissions-tree.md](s2a-permissions-tree.md), the split).
S3 as planned holds 16 requirements and two hard problems, real time and git; this plan proposes to split it
(below), as S2 was, and covers the first part. Every step that changes how the interface looks updates its
stories and republishes the review catalogue (`frontend.md`). The screens follow the agreed prototype
([`docs/design/shell.html`](../design/shell.html)) and [DESIGN.md](../../DESIGN.md).

**Exit:** two members type in the same paragraph of a document in a database collection and each sees the
other's change within a second, with nothing lost; each sees who else is there and where; every element of
the editor (FR-C-01) can be made, changed and removed, and survives saving and loading as markdown; nothing
needs saving, and closing the page loses nothing; a member whose edit permission is removed while typing can
no longer change the document and is told so, and a reader is never offered to; versions are recorded at
most every 5 minutes and when the last person leaves, each with its author; an editor attaches images and
files, sets a cover, and an attachment is served only to who may read its document and to its share link's
viewers; a share link's page shows the document formatted; an editor creates a document from a template; a
collection administrator writes the collection's description. All of it in the agreed design, in Italian and
English.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## The split proposed

| Part | Requirements | Why there |
|---|---|---|
| **S3a** (this plan) | FR-B-11, FR-B-12, FR-B-19, FR-C-01 to FR-C-05, FR-C-10 to FR-C-12, FR-C-15 (the editor and the share link's page), FR-D-01, FR-D-02, in database collections | The editor, real time and versions are the base everything after builds on (S4 history, S5 comments, S7 offline, S8 agents) |
| **S3b** | FR-B-02, FR-C-02 (git files), FR-C-03 and FR-C-05 in git collections, FR-C-06 (changes from outside), FR-D-01 (versions as commits) | Git collections: the same editor and sync over a repository on disk, every version a commit, changes made outside merged in. The archive format of decision-19 is already the file format FR-B-02 asks, so the files and their front matter carry over |

Accepted by the owner with the plan (2026-10-08): `implementation-plan.md` holds the two rows.

## Criteria

Closed in S3a:

- Editor: AC-C-01-1, AC-C-02-1, AC-C-02-3 (the git profile's offer is checked again in S3b); AC-C-15-1 for the editor and the share link's page.
- Real time: AC-C-03-1 and AC-C-05-1 in a database collection (git in S3b); AC-C-04-1 for members (agents in
  S8); AC-C-12-1.
- Versions: AC-D-02-1, AC-D-01-3; AC-D-01-1 for members (the history is read in S4, agents arrive in S8).
- Attachments: AC-C-10-1, AC-C-10-2, AC-C-10-3, AC-C-11-1.
- Templates and descriptions: AC-B-11-1, AC-B-12-1, AC-B-19-1.
- A document drawn from its JSON (FR-B-24): AC-B-24-1, AC-B-24-2, AC-B-24-3.
- NFR-003 measured: 10 connections to one document, each change shown to the others within a second.

Left for later, each by its slice: AC-C-03-2, AC-C-04-1 and AC-D-01-1 for agents (S8, the MCP server);
reading and undoing versions (S4); AC-B-02-1, AC-C-02-2, AC-C-06-1, AC-D-01-2 (S3b); offline (S7).

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a; the WebSocket joins it as
connect, read and write.

## Steps

Each step is one subtask of task-74 (step n is task-74.n) and one branch (`feature/s3a-<n>-<slug>`, a decision on
`decisions/decision-<n>-<slug>`). "Starts from" is the first failing test; "Verification" is what closes the
step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Editor decision** (decision-21): Tiptap 3 and the exact open-source extensions for every FR-C-01 element (callouts, footnotes and mentions where no MIT extension exists are ours), `@tiptap/markdown`, the syntax highlighter, Hocuspocus server and provider, `@fastify/websocket`; versions, licences and maintenance checked at primary sources (L-002) | (a decision, no code) | — | Proposed with its sources; accepted or rejected by the owner |
| 2 | **The shared schema** (`packages/editor-schema`): the extension set as one module for the browser and, headless, the server; two profiles, full and git (FR-C-01); the editor's JSON saved and loaded identical, and markdown made from it (decision-21, way E) | AC-C-02-1: a document holding every FR-C-01 element, saved and loaded, is not identical | AC-C-02-1, AC-C-02-3 | One test per element; the git profile's markdown round trip identical; the server makes markdown headless, without a DOM |
| 3 | **Real time on the server**: Hocuspocus on Fastify's port through `@fastify/websocket`; a connection opened with a short-lived token from a signed-in session, read-only for a reader; every change checked against the member's current right; the Yjs state kept in `yjs_state`, the editor's JSON in `documents.content` and its markdown in `documents.body` made from it, the state built from the markdown where there is none (every document made before S3a) | Two Yjs clients on one document: the second does not see the first's text | AC-C-12-1 (server), AC-C-05-1 (server) | A reader's change refused; edit taken away mid-session, the next change refused with a reason the client can show; the matrix for connect, read, write; rate limited (NFR-012) |
| 4 | **The editor on the page**: Tiptap with collaboration on a document's page, a toolbar for every FR-C-01 element by mouse and keyboard, presence (names and cursors), saved or sending shown, read-only with no toolbar for a reader; emoji drawn as Twemoji without changing the text (FR-C-15) | The editor's stories fail to load | AC-C-01-1, AC-C-04-1 (members), AC-C-15-1 (editor) | Stories with axe for each element and state; keyboard as in the prototype; Italian and English |
| 5 | **Versions**: a version recorded at most every `HOMELAB_VERSION_MINUTES` (5) while a document is edited and when the last participant leaves, with its author and the markdown, in `versions`; S4 reads them | AC-D-02-1: 12 minutes of typing leave more than 3 versions (a clock the test moves) | AC-D-02-1, AC-D-01-1 (members) | The last version holds the final content; a document nobody changed records none |
| 6 | **Attachments decision** (decision-22): uploads through `@fastify/multipart` or a raw body as in step 12 of S2b, how the type is found from the bytes rather than the name, and how files are served (inline for images only, `Content-Disposition: attachment` and `nosniff` for the rest, CSP) | (a decision, no code) | — | Proposed with its sources; accepted or rejected by the owner |
| 7 | **Attachments**: attach images and files up to `HOMELAB_ATTACHMENT_LIMIT` (10 MB) to a document, shown or offered for download, an image set as cover; served only after the document's read check, or to its share link's viewers; deleted with the document | AC-C-11-1: an attachment's address answers a member who may not read its document | AC-C-10-1, AC-C-10-2, AC-C-10-3, AC-C-11-1 | The matrix with no session and through a share link; an HTML file downloaded, never shown; audited |
| 8 | **The document drawn from its JSON** (FR-B-24, owner, 2026-10-12): one renderer, through the shared schema and without a DOM, draws the editor's JSON as HTML, so nothing markdown lacks is lost: the share link's page shows it, read-only, its images through the link, emoji as Twemoji; a member exports a document as one HTML file, its CSS and images inside, no script; printing a document gives its title and content only, in a layout for paper | The public page's story shows the markdown as plain text | AC-C-15-1 (share link's page), AC-B-24-1, AC-B-24-2, AC-B-24-3 | Nothing but the document reaches the page or the file (FR-A-16): no presence, comments, children or editing; the exported file opened with no network |
| 9 | **Templates**: a collection's templates (title, body, metadata) made, changed and deleted by its editors and administrators; a document created from one copies it | AC-B-12-1: a reader's template is accepted | AC-B-11-1, AC-B-12-1 | The matrix; a template changed later leaves the document as it was |
| 10 | **Collection descriptions**: written with the editor (FR-C-01 formatting), kept as markdown, shown at the top of the collection's page; changed by its administrators or a personal collection's owner | AC-B-19-1: a reader is shown an empty description | AC-B-19-1 | A writer cannot change it; no empty block when there is none |
| 11 | **NFR-003 measured**: a script in `packages/server/measure/` with 10 connections to one document, 5 typing and 5 applying changes on the server as agents will, each change seen by the others | (a measurement) | NFR-003 (database) | Times recorded in the plan's evidence; over a second is a defect, not a note |
| 12 | **End to end and closure**: two members type in the same paragraph in two browsers; one closes the page and reopens it; a collection administrator takes a writer's edit right while they type; a reader opens the same document; desktop and 360 px, by keyboard; the plan closed | The end-to-end test of two members typing in one paragraph | AC-C-03-1 (database), AC-C-05-1, AC-C-12-1 (end to end) | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- **Steps 1 and 6** propose the two decisions this plan needs, one at a time (AGENTS.md §11.2), each before
  the step that uses it.
- **Agents' changes** (decision-2 point 4) are built in S8 with the MCP server; step 11 applies changes on the
  server the same way only to measure NFR-003.
- **Versions are recorded, not yet shown**: reading, comparing and restoring them is S4 (FR-D-03 to FR-D-05).
  Until then, the versions table is checked by the server's tests.
- **Callouts, footnotes and mentions** (FR-C-01): step 1 checks whether an MIT extension exists for each;
  where none does, step 2 writes ours in the shared schema, with its markdown form (decision-6 point 2).
- **What a mention names** (FR-C-01): a member, found as the permission fields find them (FR-A-07); it does
  not notify anyone until S5 (notifications).

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| Markdown made from a document drops more than what it cannot write | Exports, share links or a git file lose text (AC-C-02-3) | The editor's state is the stored form (decision-21, way E); step 2 tests the markdown of every element, and the git profile's round trip identical |
| A change slips past the permission check on the socket | A reader or a member whose right was taken writes (FR-C-12) | Checked in Hocuspocus's `beforeHandleMessage` on every message, against the member's current right, not the one at connection; tested with the right taken away mid-session |
| `documents.content`, `documents.body` and the Yjs state drift apart | Exports, share links and search read old text | One writer: the JSON and the markdown are made from the Yjs state whenever it is stored; the state built from the markdown only where none exists |
| Many versions or none | History unreadable (FR-D-02) or changes lost | A test clock in step 5; the version on the last participant leaving tested on its own |
| An attachment served as a page | Script run in the product's origin | Images only inline, everything else as a download with `nosniff`; type from the bytes (step 6) |
| The client's size budget | The editor and its extensions make the first load slow (task-61) | The editor is a chunk loaded with a document's page, not with the shell; measured in step 4 |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | — (a decision): decision-21 proposed with its sources (npm registry, OSV, the release notes of `@fastify/websocket`); the owner asked for a deeper check: three strands at primary sources and a headless round trip of `@tiptap/markdown` found colours, superscript, subscript, alignment and rich tables lost, and HTML read only with a DOM; ways A, B, C, then E weighed, MDX left aside | Accepted by the owner on 2026-10-08 with way E: FR-C-01, FR-C-02, FR-B-19, AC-C-02-3, scope C1 and UC-010 changed first; L-017 |
| 2 | `schema.test.ts` failed to load (`./markdown.ts` not found); then a code block holding a fence came back cut and a link with brackets and a quoted title wrecked its paragraph (`expected … to match object`), and with each conversion given its own `marked` the callout, footnote and mention tokenizers were lost (`\[!WARNING\]`), its defaults read once before `use` replaced them | `packages/editor-schema`: Tiptap 3.31.4 at exact versions (decision-21); two profiles, full and git (FR-C-01: no underline, colour, highlight, superscript, subscript, alignment or indent in git, table cells one paragraph); ours: callouts as GitHub alerts, footnotes as `[^1]`, indent (full profile), mentions as links to a `mention:` address, code fences longer than any backticks inside, links between angle brackets where the address needs them and titles escaped, tables without the blank lines Tiptap adds; each conversion on its own `marked`, through a small typed adapter whose defaults are read live (tiptap#8316). 5 tests, in Node with no DOM: every FR-C-01 element saved through Yjs and loaded identical (AC-C-02-1); markdown made from it holds what markdown writes and the text of the rest (AC-C-02-3); a git file read and written again identical byte for byte; the tricky code, link and mention back; the git profile offering only plain markdown's elements. The lint's readonly-parameter rule allows Tiptap's `JSONContent` and `CommandProps` and Yjs's `Doc`. `components.md` rule 5 updated. 328 tests and 80 end-to-end, 4 skipped; one full run timed out once on `main.test.ts` under load (task-73), the next passed |
| 3 | `realtime.test.ts`, 8 of 8 failed: nothing answered on the socket (`not within two seconds`) and the ticket route did not exist | 9 tests with real clients (`@hocuspocus/provider`) on the server listening on a port: two editors see each other's text; what is typed is kept with no save, in the document's markdown once everyone leaves, and comes back (AC-C-05-1, server); a document written before real time opens with its text, its state built from its markdown; a reader's connection is read-only, what they change reaches nobody and is never stored; an edit right taken away while typing: the next change is refused, the client told with a stateless `read-only` message, and the watcher and the stored document never hold it (AC-C-12-1, server); a ticket opens one document, once; a member leaving and another arriving at once leave both changes stored (hocuspocus#1169: the race needs a slow disconnect hook, which this server does not have; the test holds the outcome); tickets past `HOMELAB_COLLAB_RATE` refused; the matrix by six roles. Hocuspocus 4.7.0 on `@fastify/websocket` 11.3.3 (9 days old by then), handlers attached at once; `onAuthenticate` (ticket, `connectionConfig.readOnly`), `beforeHandleMessage` (the right at that moment, trashed documents read-only), `onLoadDocument` and `onStoreDocument` (the Yjs state in `yjs_state`, the JSON in `documents.content`, the markdown in `documents.body`, in one transaction). `@types/ws` added for the socket's type; the lint's readonly-parameter rule allows `ws`'s `WebSocket`. Five runs of the file in a row, 9 of 9 each. `interfaces.md`, `data-model.md`, `deploy/homelab.env.example` updated. 337 tests and 80 end-to-end, 4 skipped; one full run timed out once on S2a's four-browser test on WebKit desktop (task-73), the next passed |
| 4 | The editor's and the bar's stories failed to load (`./editor.tsx`, `./docbar.tsx` not found); then, with them written: selecting with Shift+Home is not implemented by `user-event` in a contenteditable, a "/" query stops at a space, the footnote was put at an end the chain had moved (`Position 78 out of range`), a link alone on its line was a 20 px target (axe `target-size`), React Aria's list chose nothing on a click (a press selects, not acts), the server let a client name itself (`not within two seconds`); in the real page the editor crashed, its view read before it was mounted (`[tiptap error]: The editor view is not available`), which no story showed | `views/editor`: the editor over the document's Yjs state, the full profile (decision-21); a floating bar on a selection (bold, italic, underline, strike-through, code, link, highlight; More: five colours from the hues' ink, superscript, subscript, alignment, indent); "/" for blocks and "@" for people, one suggestion mechanism and a list drawn by React Aria's ListBox, the focus in the text, the active option through `aria-activedescendant`; emoji drawn by Twemoji as decorations, the text unchanged (FR-C-15); others' cursors; read-only for a reader, its attributes set again in full when that changes (tiptap#8407). `DocBar`: saved, saving, offline, read-only, or that the right to write is gone, and who else is here. `shell/collab.ts`: one connection per document, a ticket asked at each connection, the stateless `read-only` message turning the editor read-only. Server: who is here named from the member's record, never as an agent (`beforeHandleAwareness`). 14 editor stories and 6 for the bar with axe, Italian and English; 10 real-time tests. The editor is the document page's chunk (250 KB gzipped), the shell's unchanged (162 KB); the stories' dependencies pre-bundled, TanStack's among them, which had made Vite reload the stories on a cold cache since before this step. The full end-to-end suite then failed a different test in each run (task-73, owner's choice A): six workers, every browser at density 1, the export's download in a tab of its own; three full runs in a row green, 80 of 80. S1's end-to-end test now finds the editor and "Saved" where it found "This document is empty.". `DESIGN.md`, `interfaces.md`, `frontend.md` updated; L-018 |
| 5 | `versions.test.ts`, 3 of 3 failed: no `versions` table | 3 tests on a clock the test moves, stores 20 ms after a change (`HOMELAB_COLLAB_DEBOUNCE_MS`): twelve minutes of typing at five-minute intervals leave two or three versions, the last with the final content, all by the writer (AC-D-02-1); a version by each member who changed it, two minutes apart, no agent (AC-D-01-1, members); a document opened and left unchanged records none. A `versions` table (the editor's JSON, lossless); a version when `HOMELAB_VERSION_MINUTES` (5) have passed since the last, or since editing began, at a store, and when the last participant leaves (`beforeUnloadDocument`), each only when the content differs from the last; the author is whoever made the last change, from the store's `lastContext` (a separate `onChange` hook had nothing to wait for, which the lint's two promise rules refuse together). The real-time tests' clients moved to `test/collab.ts`, shared. `data-model.md`, `deploy/homelab.env.example` updated Then the owner asked that a version name everyone who changed it, not only the last: FR-D-01 changed and AC-D-01-3 added first (owner, 2026-10-12; in git, the first author the commit's author and the others its co-authors). RED: with the old collection, one member per store, AC-D-01-3 failed (the first author missing). GREEN: `version_authors` (version, position, member, agent); every change counted by the member whose connection sent it, from the Yjs update's origin (`isTransactionOrigin`), in the order of their first change, the list emptied when a version is recorded; 4 version tests, 14 real-time tests in all. Also corrected: the export test's failure on WebKit, put down to the download in step 4, came from a page load begun while the sign-in still redirected; the test now waits for the home page after signing in, and downloads in its own page again (60 of 60 on WebKit). `data-model.md` updated |
| 6 | — (a decision): decision-22 proposed with three strands at primary sources (upload, the file's type, serving and headers); found on the way: the server sends no security header at all, which the decision now covers for the whole app; the owner asked for SVGs shown inline, and a fourth strand on how others do it (GitHub, GitLab, Outline, Mattermost, Docmost, Discourse, MediaWiki, Nextcloud) corrected the proposal | Accepted by the owner on 2026-10-12: the file as the request body, the type from its first bytes by our own check, SVG in `<img>` with GitHub's and GitLab's headers together, every other file a sandboxed download, `@fastify/helmet` with a strict CSP |
