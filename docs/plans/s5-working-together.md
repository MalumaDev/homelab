# S5: working together

Status: Approved by the owner, 2026-10-15, with the seven proposals as written, after the research the owner asked for. Task: task-97 (S5a: subtasks task-97.1 to task-97.10). **S5a done, 2026-10-16**; **S5b approved by the owner 2026-10-20** with its seven proposals as written (subtasks task-97.11 to task-97.20). Open from S5a, as tasks: task-99 (end-to-end runs failing at random on a 30 s wait), task-100 (a card from a list of people), task-101 (a mention in the text reached by keyboard), task-102 (followers told of a restore's and an outside change's versions); left for their slices: agents' cards, notifications and versions (S8).

The fifth slice of [implementation-plan.md](implementation-plan.md): members work on documents together beyond
typing at once. They comment on a passage or a whole document, reply and react; mention members and groups in
comments and in documents; follow documents; are told in the system of what concerns them; and see who someone
is from their name. Then the home gathers a member's pinned, recent and own documents under a greeting; a
member asks for access to a document they cannot read; and the owner of a personal collection asks to make it
shared. Every step that changes how the interface looks updates its stories and republishes the review
catalogue (`frontend.md`).

**Exit:** a reader comments on a passage and on the whole document, another replies and reacts, and the
comment stays on its passage while the text around it changes, or stays on the document, marked detached, once
the passage is gone; its author or an administrator deletes it, nobody else; `@` in a comment or a document
offers members and groups, and a mention notifies them once, in a document only when it is added; a member
following a document is told of a new version by someone else; notifications reach only members who may read
the document, are listed newest first with the unread count, and are marked read; a name shows its card; the
home greets the member and shows their pins, recent and created documents; a member asks for access and every
administrator is told; an owner asks to make a personal collection shared and an administrator approves it; all
of it in the agreed design, in Italian and English, by keyboard, at 360 px.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What the owner decides before the plan

The research for this plan (FR-A-14, FR-B-21, FR-C-15, FR-E-01 to FR-E-15 and their criteria; the prototype's
comments rail, mention list, notifications, follow and pin, home, person card and access screen; the editor's
mention since S3a) found seven points only the owner can settle. Each has a proposal.

| Question | Proposal | What it changes |
|---|---|---|
| S5 holds 18 requirements, more than any slice so far | **Two plans, as S2 and S3**: **S5a**, comments, reactions, mentions, notifications, following and people's cards (this plan's steps); **S5b**, the home, access requests and a personal collection made shared, planned once S5a is done, its missing screens designed first | implementation-plan.md's S5 row in two |
| Where a comment, and the passage it is on, are kept. A comment is not part of the document: it must not enter its text, versions, git file or exports, and its passage must follow the text as others type (FR-E-04) | **In the database, beside the document**, with its quoted words: a comment's passage held as two Yjs relative positions (its start and end in the shared text), which follow every insertion and deletion; the editor draws the passage from them; a passage whose two positions meet, its text removed, is detached. Yjs and its ProseMirror binding (`@tiptap/y-tiptap`) are already in the product: no new library. A decision records it, checked at sources | A decision; data-model.md (`comments`, `comment_reactions`) |
| How a comment is written: plain text, or the editor's rich text | **Plain text with mentions and line breaks**, as the prototype's text fields; emoji drawn as everywhere (FR-C-15); at most 4,000 characters | A criterion for FR-E-01 (step 1) |
| Deleting a comment others replied to. The prototype has no delete (FR-E-03) | **A comment with replies is shown as "This comment was deleted", its replies kept**; one without is gone; a thread whose comments are all deleted is gone. Delete sits in a comment's own menu, asked before, for its author and administrators | A criterion for FR-E-03 (step 1); designed in step 5 |
| How a group is mentioned in a document's text, which in a git collection is also a file, where a member's mention is a link to their e-mail address (FR-C-01) | **`[@Platform team](mention:group:Platform team)` in a database collection's markdown; in a git collection's file the text `@Platform team`**, as a member's without an e-mail address, so that no system's link is in a file. (Corrected in step 1: the plan first said a file's member mention held an identifier, which FR-C-01 has ruled out since S3b) | FR-E-05 and AC-E-05-2 (step 1) |
| How an open page learns of new comments and notifications. The legacy polled; nothing pushes outside a document's real-time connection | **Comments**: a short message on the document's existing real-time connection, after which every page open on it reads the comments again. **Notifications**: the unread count read when a page opens, when its window comes back into focus and every 60 s; push can follow if the owner wants it sooner | NFR (none changed); interfaces.md |
| Comments in exports and git collections | **Not exported and not in the repository**: an archive and a git file hold documents only (FR-B-13, decision-25); comments stay in the system with their document, and go with it to the trash and back, deleted with it | A criterion for FR-E-01 (step 1) |

### What others do (owner's request, 2026-10-15)

- **A comment's passage.** Two designs are in use. A *mark* in the document's text, carrying the thread's
  identifier: Tiptap's own Comments extension ([docs](https://tiptap.dev/docs/editor/extensions/functionality/comments)),
  Outline (its `comment` mark, [source](https://github.com/outline/outline/blob/main/shared/editor/marks/Comment.ts),
  written to markdown as nothing, so the passage is lost on the way through markdown), BlockNote (a mark, its threads
  in the same Yjs document, which [its documentation](https://www.blocknotejs.org/docs/features/collaboration/comments)
  says requires write access to comment), and the legacy (`legacy:shared/content-extensions.ts:46-67`, written into
  its markdown files as `{anchor:id}…{/anchor}`, `legacy:shared/markdown-io.ts:330-333`, orphaned marks left in the
  text). Or data *beside* the document, anchored by Yjs relative positions, which y-prosemirror recommends for
  "cursors, comments, annotations" ([README](https://github.com/yjs/y-prosemirror)), resolved to `null` once their
  text is gone. For this system the mark fails three ways: a reader, who comments (FR-A-10), has a read-only
  connection and cannot write a mark into the text; a mark changes the text, so commenting would record versions,
  show in differences and travel with a restore; and a git file has no place for it (decision-25: the file is the
  document), so a git document opened from its file would lose every passage. The proposal above stands; it also
  keeps each comment's quoted words, shown in its thread and kept when it is detached.
- **Deleting a comment others replied to.** Slack keeps the replies under "This message was deleted"; the Google
  Drive API keeps a deleted reply as an empty one. The proposal follows them.
- **Telling an open page.** Products push events over a socket per document and per member (comments to the
  document's room, notifications to the member's). The proposal pushes comments on the document's existing
  connection and reads the notification count on opening, on focus and every 60 s; a member's own push channel can
  follow without changing who is notified (FR-E-11).

Left for S8, each with its agent: AC-E-07-1's agent (a version recorded by an agent) and AC-E-15-1's agent card.

## Criteria

Closed in S5a: AC-E-01-1, AC-E-01-2, AC-E-02-1, AC-E-03-1, AC-E-03-2, AC-E-03-3, AC-E-16-1, AC-E-05-2, AC-E-04-1, AC-E-05-1, AC-E-06-1, AC-E-06-2, AC-E-07-1 (members),
AC-E-08-1, AC-E-09-1, AC-E-10-1, AC-E-11-1, AC-E-11-2, AC-E-15-1 (members), AC-C-15-1 (comments and reactions),
and the criteria step 1 adds.

In S5b: AC-A-14-1, AC-A-14-2, AC-B-21-1, AC-B-21-2, AC-E-12-1, AC-E-13-1, AC-E-14-1.

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a; a reader comments (FR-A-10).

## Steps (S5a)

Each step is one subtask of task-97 and one branch (`feature/s5a-<n>-<slug>`). "Starts from" is the first
failing test; "Verification" is what closes the step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first** (AGENTS.md §8), as the owner settles them above: a comment's text, length and where it is kept; a deleted comment with replies; a group's mention in markdown | (documents) | — | Approved by the owner; `tools/doclint.py trace` |
| 2 | **A decision**: comments kept beside the document, their passage as Yjs relative positions, checked at sources (Yjs, `@tiptap/y-tiptap`, alternatives such as comment marks in the text) | (decision) | — | Accepted by the owner |
| 3 | **Comments on the server**: `comments` and `comment_reactions` (a migration); list a document's threads, comment on a passage (its two positions) or the whole document, reply, react from the fixed set and take it back, delete as its author or an administrator, a whole thread as its first author or an administrator, resolve and reopen a thread; for whoever reads the document; gone with it, kept through the trash; a message on the document's connection when they change | `comments.test.ts` AC-E-01-1, AC-E-01-2, AC-E-02-1, AC-E-03-1 to AC-E-03-3, AC-E-16-1 | AC-E-01-1, AC-E-01-2, AC-E-02-1, AC-E-03-1 to AC-E-03-3, AC-E-16-1 | The matrix |
| 4 | **A passage that follows the text**: the positions made from a selection and resolved back in the shared document, detached when they meet; in `editor-schema`, tested with Yjs alone | `anchor.test.ts` AC-E-04-1: words added before, the passage deleted | AC-E-04-1 | Property-style: random edits around a passage never move it onto other words |
| 5 | **The comments rail** as the prototype: the docbar's toggle with the count, the new comment on a selection from the floating bar (a reader's only button) or on the whole document, threads and replies, reactions with who gave them, the passage marked in the text and reached from it, detached, delete with its question and a whole thread with its own, resolve and reopen, resolved threads shown on request, at 360 px a bottom sheet; by keyboard | Stories of each state (empty, threads, reply, reactions, detached, delete asked, deleted with replies, a thread deleted, resolved and shown, a reader) | AC-E-01-1 to AC-E-04-1, AC-E-16-1 (interface), AC-C-15-1 (comments) | Stories with axe; the catalogue republished |
| 6 | **Mentions of groups**: the `@` list of members and groups in a comment and in a document (the directory), a group's mention node and its markdown, the people the mention names (a group's members as of their last sign-in) | `mention.test.ts` (markdown both ways); a story AC-E-05-1 | AC-E-05-1 | The git file of a document mentioning a group, read with git |
| 7 | **Notifications on the server**: `notifications`, `subscriptions` (migrations); one writer, its channels behind it (the system's list first, FR-E-11), each notification checked against who may read its document when sent, with the title and at most 200 characters; from a mention in a comment, a comment on a document the member commented on, a version of a followed document by someone else, a mention added to a document between two versions; the newest 200 kept; list, unread count, mark one or all read; follow and stop following | `notifications.test.ts` AC-E-06-1, AC-E-06-2, AC-E-07-1 (members), AC-E-08-1, AC-E-09-1, AC-E-10-1, AC-E-11-1, AC-E-11-2 | Those | The matrix; a channel for the test receiving exactly what the list shows |
| 8 | **Notifications in the interface** as the prototype: the bell with its count, the panel with each notification's sentence, link and time, mark one or all read, the empty state; follow and stop following in the document's More menu; the count read on opening, on focus and every 60 s | Stories (none, unread, read, many); the menu's follow | AC-E-09-1, AC-E-10-1 (interface) | Stories with axe; the catalogue republished |
| 9 | **People's cards** (FR-E-15): `GET /api/people/{id}?collection=` (name, e-mail, groups, role in the collection, nothing of what the viewer may not read); the card as the prototype from the faces of those present, a comment's author, a mention and a list of people | `people.test.ts` AC-E-15-1 (members); stories | AC-E-15-1 (members) | The matrix; stories with axe |
| 10 | **End to end and closure**: a reader comments on a passage, a writer replies, reacts and edits around it, then deletes the passage; a mention in a comment and in a document; the bell, read and marked; a card; desktop and 360 px; the plan closed | The end-to-end test of the exit (S5a's part) | The exit's S5a criteria end to end | `make verify`; the plan closed (AGENTS.md §12.2) |

## S5b: the home, access requests, a personal collection made shared

Approved by the owner 2026-10-20, with the seven proposals as written. The research for it (FR-A-11, FR-A-14, FR-B-21, FR-E-12 to FR-E-14 and
their criteria; the prototype's home, greeting, pin buttons and access screen; the client's home and the end-to-end
tests that start from it; S5a's notifications) found seven points only the owner can settle. Each has a proposal.

| Question | Proposal | What it changes |
|---|---|---|
| Where the home's collections list and new-collection form go. Today the home is "Your collections", the list and the form, and every end-to-end test starts from them; the prototype's home is the greeting, pins, recent and created documents, the collections being in the sidebar | **The prototype's home**: the greeting with the day, then invitations waiting for an answer (as today), pinned, recently viewed and created by you; "New collection" a dialog opened from the sidebar and from the first-time home, as the prototype; the collections stay in the sidebar. The end-to-end tests move to the sidebar's link and the dialog in the same step | The home (step 4); the end-to-end helpers |
| The access screen and FR-A-11, under which a member never learns that a document exists. The prototype shows "You need access to this document" | **The same screen for a document one may not read and for one that does not exist**, without its title; a request for one that does not exist is answered as sent and tells nobody. One request open per member and document; asking again changes nothing | FR-A-14 and a criterion (step 1) |
| Whether the member who asked is told once access is given. The prototype's screen says so; FR-A-14 does not | **Told**: when a change to a document's permissions lets them read it, each open request for it is closed and its member notified with the document's link | FR-A-14 and a criterion (step 1) |
| Who is asked for a document in a personal collection. Administrators may not read one (FR-B-16), so they cannot give access to it | **Its owner, not the administrators**: they change the collection's invitations or the document's permissions | FR-A-14 and a criterion (step 1) |
| Where an administrator answers a request to make a personal collection shared. They cannot open the collection (AC-B-21-1) | **An administration page, Requests**, beside the audit: the collection's name, its owner, and what each invitation would become, with Approve and Decline (a reason optional, told to the owner); the notification links there. The owner asks from the collection's page and sees the request waiting | FR-B-21's criteria (step 1); the page designed in step 2 |
| Notifications name a document; these name a collection or a request | **A notification names what it is about**: a document, or a collection; three kinds added, access asked, access given, sharing asked and answered | notifications' contract, data-model.md (step 1) |
| How many recent views are kept, and how many created documents are shown. FR-E-13 says the 30 most recent, leaving out any no longer readable (AC-E-13-1: 31 viewed, one lost, 30 shown) | **The 50 newest views per member kept**, a view being the document's page opened; the home shows the 30 newest readable; **the 30 newest created documents** still readable | data-model.md (`pins`, `recent_views`) |

Its missing screens, the administrator's requests and the owner's request, are designed first, as stories in the
catalogue for the owner to see, as the audit page was in S4.

## Steps (S5b)

Each step is one subtask of task-97 and one branch (`feature/s5b-<n>-<slug>`).

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first** (AGENTS.md §8), as the owner settles them above: FR-A-14 (the same screen for none, told when given, a personal collection's owner asked), FR-B-21 (the requests page, a reason), the notification kinds | (documents) | — | Approved by the owner; `tools/doclint.py trace` |
| 2 | **The missing screens designed**: the administrator's Requests page, the owner's request on the collection page and its waiting state, the answer told; stories only | Stories of each state | — | Shown to the owner in the catalogue |
| 3 | **Pins and recent views on the server**: `pins`, `recent_views` (a migration); pin and unpin a readable document; a view recorded when the page is read; the home's lists, readable only | `home.test.ts` AC-E-12-1, AC-E-13-1 | AC-E-12-1, AC-E-13-1 | The matrix |
| 4 | **The home as the prototype**: the greeting after the device's time and language, varying by day (Monday morning and Friday afternoon their own); invitations; pinned, recent, created; the new-collection dialog from the sidebar and the empty home; the end-to-end tests moved | Stories AC-E-14-1 (08:10 Tuesday, 19:45, Italian); the first-time home | AC-E-14-1 | Stories with axe; the catalogue republished |
| 5 | **Pin and unpin** on a document's page and the home's cards | Stories; the menu | AC-E-12-1 (interface) | Stories with axe |
| 6 | **Access requests on the server**: `access_requests` (a migration); asked with a note of at most 200 characters, one open per member and document, unknown and unreadable answered alike; administrators told, or a personal collection's owner; closed and told when a permission change lets the member read | `access-requests.test.ts` AC-A-14-1, AC-A-14-2 and step 1's criteria | AC-A-14-1, AC-A-14-2 | The matrix |
| 7 | **The access screen** as the prototype: the note with its counter, sent, already asked; the notifications that link to it | Stories; the document page's 404 | AC-A-14-1 (interface) | Stories with axe |
| 8 | **A personal collection made shared, on the server**: asked by its owner only; administrators told; approved (one transaction through the audit writer: shared, its owner its administrator, invitations made roles, a member's unanswered invitation dropped) or declined with a reason; the owner told | `sharing-requests.test.ts` AC-B-21-1, AC-B-21-2 | AC-B-21-1, AC-B-21-2 | The matrix |
| 9 | **The requests page and the owner's request** as step 2 designed them | Stories | AC-B-21-1, AC-B-21-2 (interface) | Stories with axe; the catalogue republished |
| 10 | **End to end and closure**: S5's exit for S5b's part on every browser and size; the plan closed | The exit's S5b criteria end to end | — | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- Step 2's decision is the only one; no new library.
- The seven points above are the owner's; step 1 writes them into the requirements before any code.
- Still open, outside S5: task-87, task-88, task-90, task-93; OQ-034, OQ-035, OQ-036.

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| A passage's positions resolved against a document state that lacks the items they point to (a page not yet synced) | The passage drawn in the wrong place, or detached when it is not | Resolved only once the document is synced; property-style tests on random edits (step 4) |
| A git document's text replaced from outside (an outside change merged as one Yjs change) | Passages inside a rewritten paragraph detach | Expected and shown as detached (FR-E-04); the merge keeps unchanged blocks, so other passages hold |
| Notifications for every version of a busy followed document | A flood | A version is recorded at most every 5 minutes while edited (FR-D-02); one notification per version, by its authors |
| A group mention reaching members who lost access | Content leaked (KP-007) | Each recipient checked against who may read the document when sent (FR-E-08) |
| Polling every 60 s with many members | Load | One small count query per page; push left for later if needed |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | — (documents) | FR-E-01 (plain text, 4,000 characters, kept beside the document, never in its text, versions, file or exports, with it through the trash), FR-E-03 (a comment with replies shown as deleted), FR-E-04 (the words it was made on), FR-E-05 (a group's mention, the text in a git file) changed; then, at the owner's question, FR-E-03 (a whole thread deleted by its first author or an administrator) changed and FR-E-16 (resolving a thread, in the legacy and lost from the requirements) added; AC-E-01-2, AC-E-03-2, AC-E-03-3, AC-E-05-2, AC-E-16-1 added, AC-E-04-1 extended; the plan's point on a group's mention corrected |
| 3 | `comments.test.ts`: the comments' routes answered 404 (none) | `comment_threads`, `comments`, `comment_reactions` (migration 0027; three tables where decision-26 named two, the thread's passage and resolution kept once); the routes for whoever reads the document, changed outside the trash only; a comment deleted by its author or an administrator, the first of a thread with replies kept without its text, a thread left with nothing gone; a whole thread by its first author or an administrator; reactions from the fixed set; resolved and reopened; the pages open on the document told on its real-time connection. Tests: AC-E-01-1, AC-E-01-2 (the length; nothing in the document's text or versions; through the trash; gone with it; the git file and the archive left to step 10, which reads them), AC-E-02-1, AC-E-03-1 to AC-E-03-3, AC-E-16-1, every role, the message to an open page |
| 4 | `anchor.test.ts`: `anchor.ts` missing; then, written on y-tiptap's resolver alone, a passage at the document's first character read as detached (y-tiptap's `isMisresolvedTextPosition` answers null for any text position there; two tests failed) | `editor-schema/src/anchor.ts`: a passage made from a selection, its start held to its first character and its end to its last (words typed against either end stay outside), base64 as the contract carries it, the words kept up to 500; resolved back with a text position read from the start of its text, so the first character holds; detached when the two meet or are gone. Tests: AC-E-04-1, words against either end, part deleted and the paragraph removed, inside a quote, another copy of the document, 200 runs of 20 random edits around a passage |
| 5 | `comments.stories.tsx`, `passages.stories.tsx`: the rail and the passages missing; then the passage story failed: a word typed before a passage drew the mark one edit late (`Now: Tag the re`), as a change typed in the editor reaches Yjs only after the editor's decorations are made | `views/comments.tsx` (the rail: a new comment on the selection or the whole document, threads with their words or on the whole document, detached with its words, replies, the four reactions drawn by Twemoji (owner, 2026-10-16) with who gave them, a comment and a whole thread deleted after their question by whoever may, resolved and reopened, resolved threads shown on request; beside the text from `lg`, a bottom sheet below it); `views/editor/passages.ts` (each passage a decoration, resolved from Yjs once synced and on every change that came through Yjs, mapped by the editor for a change typed here; reached by pointer and by Enter; detached when drawn nowhere); the floating bar's Comment button, a reader's only one; the docbar's toggle with the open threads' count; `useCollab` told when synced and when the comments changed; `.oxlintrc.json` allows `EditorState` as it allows `Node`. Stories: empty, threads, on the selection, reply, reactions, detached, delete asked, deleted with replies, a thread deleted, resolved and shown, a reader, an administrator; a reader's selection bar; a passage reached, followed and detached. The 360 px sheet and the container's calls end to end in step 10 |
| 6 | `mention.test.ts`: `groupMention` missing; `comments-data.test.ts`: `mentionQuery`, `storedText` missing | A group's mention is the mention node with the identifier `group:<name>` (groups have no identifier of their own): `[@Platform team]` linked to `mention:group%3APlatform%20team` in markdown, the identifier encoded as a member's is, and `@Platform team` in a git file, as a member's without an address. The `@` list offers members and groups, a group marked as one, in a document and in a comment's field (the editor's listbox, driven from the field by the arrows, Enter, Tab and Escape); a comment keeps the people chosen as the same links (interfaces.md) and shows them by name, its words with emoji drawn (FR-C-15). Tests: AC-E-05-2 both ways and in a git file read from the repository; the comment's text both ways; stories AC-E-05-1 in a document and in a comment, and a kept comment's mentions |
| 7 | `notifications.test.ts`: the routes answered 404 and nothing was notified (9 failed); then, once written, every list empty: a recipient's groups were read from their session, and a member signed out has none, so nobody could read the document | `notifications` and `subscriptions` (migration 0028), and each member's groups kept on them at every sign-in (FR-E-06's "as known from their last sign-in"; the existing `groupsOf` of document permissions reads them too, which had the same gap). One writer (`content/notifications.ts`): who is told (the members mentioned and every member of a group mentioned, those who commented on the document, its followers), each once, never who acted, only if they may read the document when it is sent; the title and at most 200 characters of the comment, its mentions by name; the newest 200 kept; then each channel, none in the product, one in the test. Told from a comment (its mentions, then earlier commenters) and from a version made while editing (the mentions it added, then followers). A restore's and an outside change's versions tell no follower yet (a `ponytail:` note). Agents arrive with S8: AC-E-07-1 for members. Tests: AC-E-06-1 (and a member signed out), AC-E-06-2, AC-E-07-1 (a version, a comment), AC-E-08-1 (and the 200 characters), AC-E-09-1, AC-E-10-1, AC-E-11-1, AC-E-11-2, every role |
| 8 | `notifications.stories.tsx`: the bell missing; then axe failed every story: a document's link inside the sentence told apart by colour alone (`link-in-text-block`), now underlined | `views/notifications.tsx` (the bell with the unread count; the panel: each sentence, mentioned, commented or changed, with its document's link, the comment's words with emoji drawn, how long ago in the member's language, the unread marked for sight and for a screen reader; one read when its link is followed, all at once; the empty state); `shell/notifications.tsx` (read on opening, on the window's focus and every 60 s); Follow changes and Stop following in the document's More menu, which a reader now has too, holding only that (FR-E-10; the S2b exit's check that a reader has no More menu changed). Stories: none, unread, all marked read, all read, many. Following from the menu is a container's: its test is in step 10's end to end |
| 9 | `people.test.ts`: the route answered 404 (3 failed); `person-card.stories.tsx`: the role's word came out empty (Lingui's `t` given to a helper is not transformed, L-027) | `GET /api/people/{id}?collection=` (`content/people.ts`): name, e-mail, groups as last signed in, the role in the collection only where the viewer may read it and the person has one; the groups' parsing made one (`storedGroups`, three copies before). Who is here carries their member's identifier, set by the server. The card (`views/person-card.tsx`), one per document page (`shell/person-cards.tsx`), opened beside a face of those present, a comment's author, a member mentioned in a comment or pressed in the text; a group's mention opens none. Tests: AC-E-15-1 (members), no role where the viewer may not read or the person has none, every role, not found, no session; stories: the card, no role, loading, opened from a name and a face by keyboard, and the faces of those present, each a target of its own (the end to end found them overlapping, under 24 px each, WCAG 2.5.8; now side by side). Open: a list of people opening cards (the roles dialog), and a mention in the text reached by keyboard, both for step 10's review; agents' cards with S8 |
| 10 | `e2e/s5a-exit.spec.ts`, first runs: the test's own locators (the passage is a button named "Comments on…"; "Document" also names "Comment on the whole document"); then, on six browsers at once, the bells of members every run shares: counts and "unread" another run had changed, and the bell pressed while the home page loaded | The exit's S5a part on every browser and size, with axe and the content security policy watched: a reader comments on a passage, mentioning the writer, and on the whole document; the writer finds it on the bell, follows its link (read), replies, reacts, writes before the passage (it holds) and deletes it (detached, its words kept); the writer mentions the reader in the text and leaves; the reader finds the mention and the reply on the bell and marks all read; opens the writer's card (e-mail, groups, Writer); follows the document from its More menu. Each run's notifications told apart by a title of its own. 6 passed |
| S5b 1 | — (documents) | FR-A-14 (the same screen and answer for a document that does not exist, nobody told for it; one open request per member and document; a personal collection's owner asked, not the administrators; closed and told once granted), FR-B-21 (answered from the administration's requests, with a reason told to the owner), FR-E-07 (those asked and granted, and requests to make a collection shared), FR-E-08 (a notification about a document or a collection, a note's words), FR-E-13 (the 30 created most recently) changed; AC-A-14-3, AC-A-14-4, AC-A-14-5, AC-B-21-3 added; approved by the owner 2026-10-20 |
| S5b 2 | `sharing-requests.stories.tsx`: the screens missing; then a reason's field without a name (its label a span), now a label | `views/sharing-requests.tsx`, designed for the owner to see: on a personal collection's page, its owner's request (what sharing does and that it cannot be undone, asked after a question; waiting, with the day; declined, by whom and why, asked again); the administration's Requests (none; each request with its collection, owner and day, and what each invitation becomes, the owner its administrator, an unanswered invitation dropped; approve, or decline with a reason told to the owner). Stories: six, with axe; the catalogue republished. The notifications' new sentences are drawn with steps 6 and 8, which add their kinds |
| S5b 3 | `home.test.ts`: the routes answered 404 (5 failed) | `pins` and `recent_views` (migration 0029); `content/home.ts`: `GET /api/home` (pins, the 30 viewed and the 30 created most recently, readable only, no trashed document or template, each with its collection), pin and unpin a document one may read; a view recorded when a document's page is read, moved to the top when read again, the newest 50 kept. Tests: AC-E-12-1, AC-E-13-1 (31 viewed, one narrowed away: 30 shown; viewed again; created, a trashed one left out), every role |
