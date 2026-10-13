# S3b: git collections

Status: Approved by the owner, 2026-10-13. Task: task-84.

The second half of S3 ([implementation-plan.md](implementation-plan.md), the split of
[s3a-editor-realtime.md](s3a-editor-realtime.md)): a collection whose documents live in a git repository on
the server's disk, edited with the same editor in real time, every version a commit with its authors, and the
files changed outside the system merged in. Remote repositories, credentials, webhooks and SSH hosts stay in
S9 (FR-G-01 to FR-G-06); S3b builds what they will use. Every step that changes how the interface looks
updates its stories and republishes the review catalogue (`frontend.md`).

**Exit:** an administrator creates a git collection; its documents are edited in real time exactly as in a
database collection, with the git profile's elements; every version is a commit whose author is the first
member who changed it and whose co-authors are the others, with their names and e-mail addresses; tree
changes (create, rename, move, order, tags, icon, archive, trash, restore, delete) are commits too; the
repository, cloned and opened with git and a text editor alone, holds every document, its identifier, title,
place, order, tags, status, images and history, and no permission, comment or internal identifier; a file
changed outside the system is brought in, merged with what was typed meanwhile, and whoever typed there is
told and shown the difference. All of it in the agreed design, in Italian and English.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md), on real repositories in temporary directories
(decision-12).

## What the owner settled before the plan (2026-10-13)

The research for this plan (requirements, decisions 2, 3, 8, 19 and 21, the legacy store) found four gaps that
only the owner could close:

| Question | Owner's choice | What it changes |
|---|---|---|
| A mention in a git file: FR-C-01 writes it as a link with the member's identifier; AC-B-02-1 forbids member identifiers in the repository. Researched: GitHub and GitLab write `@handle` as text and resolve it when they draw it ([GitLab Flavored Markdown](https://docs.gitlab.com/user/markdown/)); Outline's markdown export is lossy ([outline#7396](https://github.com/outline/outline/discussions/7396)) | A link to the member's e-mail address (the text `@Ana Rossi`, the link a `mailto:` address): a plain link everywhere, a mention again when the system reads the file; a member with no address written as `@Ana Rossi` | FR-C-01's git part (step 1) |
| A commit's author (FR-D-01, FR-G-02) | The member's name and e-mail address from the identity provider; co-authors as `Co-authored-by:` trailers | decision-25 (step 2) |
| Attachments in a git collection | Inside the repository, committed with their document, so that the repository stands alone (FR-B-02) | FR-B-02 (step 1), decision-25 |
| Where attachments go, and who commits (a deeper check, decision-25) | `docs/assets/`, visible, the documents under `docs/`; the person as author, the system as committer, as GitHub's `web-flow` | decision-25 |
| How a paragraph changed on both sides merges (a deeper check, decision-25) | Its words merged as git merges lines; where they truly overlap, both kept and a merge editor that blocks nothing (keep ours, theirs, both, or write it) | decision-25, step 10 |
| Changes made outside the system before S9 brings remotes | S3b builds the merge, and brings in a commit found in the repository on disk that the system did not make: when a document is opened, and on "Check now"; S9 calls the same code after a fetch | FR-C-06 in S3b; FR-G-03 in S9 |

## Criteria

Closed in S3b:

- Storage: AC-B-01-1 (with git storage), AC-B-01-2 (rewritten: today its test posts `storage: 'git'` and expects
  it ignored), AC-B-02-1.
- Editor and real time in a git collection: AC-C-02-2, AC-C-02-3 (the git profile's offer in the editor),
  AC-C-03-1 and AC-C-05-1 in a git collection, AC-C-06-1 for changes made outside the system.
- Versions: AC-D-01-2; AC-D-01-1 and AC-D-01-3 as commits (authors and co-authors).
- New criteria the requirement changes of step 1 bring (mentions and attachments in files).

Left for later, each by its slice: AC-D-06-1 (history across renames and moves, S4), AC-G-* (bindings, S9),
offline changes merged (FR-C-08, S7, which will use step 9's merge), AC-F-01-2 (search, S6). OQ-035 (deleting a
collection, and with it a git repository) stays open.

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a.

## Steps

Each step is one subtask of task-84 (step n is task-84.n) and one branch (`feature/s3b-<n>-<slug>`, a decision on
`decisions/decision-<n>-<slug>`). "Starts from" is the first failing test; "Verification" is what closes the
step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first** (AGENTS.md §8): FR-C-01's git part writes mentions as links to the member's e-mail address; FR-B-02 keeps a document's attachments in the repository; UC-021 step 3 says changes always merge, as decision-2 changed FR-C-06; the file format decision-19 promised to the data model written there once (front matter, file and folder names, mentions, attachments); new criteria for mentions and attachments in files | (documents) | — | Approved by the owner; `tools/doclint.py trace` |
| 2 | **decision-25, the git store**: the git command line called with `execFile` from one module (no wrapper library), its minimum version; one repository per collection under the data directory, branch `main`; the system as committer, the member as author, co-authors as trailers, the commit message; which changes are commits (every version, every tree change); trash (the file removed, restored by a new commit); attachments' place and names; templates and the description kept in the database; how a foreign commit is found (the last commit the system made, kept per collection); the merge of step 9. Checked at primary sources (L-002) | (a decision) | — | Proposed with its sources; accepted or rejected by the owner |
| 3 | **One file format for exports and repositories**: the front matter, names and parsing now private to `export-import.ts` moved to one module both use; the git profile writes and reads mentions as e-mail links and attachments as relative paths | `files.test.ts`: a document with a mention and an image written to a file and read back holds the same mention (by e-mail) and image | AC-C-02-3 (files) | The export's tests unchanged and passing |
| 4 | **The git store**: a repository made, a document's file written, removed, moved; a commit with author, co-authors and message; the files read back; the last own commit known | `git-store.test.ts` on a real repository: a version committed with two authors shows the first as author and the second as `Co-authored-by` | AC-D-01-2 (store) | `git log` and `git show` on the test repository |
| 5 | **Git collections created**: storage chosen at creation by an administrator, shared collections only (personal ones bind in S9, FR-B-16); fixed afterwards; the collection's page and tree mark it "git" | `content.test.ts` AC-B-01-1 with git storage | AC-B-01-1, AC-B-01-2 | The matrix; the collection's repository exists, empty, with its first commit |
| 6 | **The tree in a git collection**: create, rename, move, order, tags, icon, archive, trash, restore, delete each written to the files and committed, as one transaction with the database's index row (FR-B-02, data-model.md) | `git-tree.test.ts`: a nested document renamed and moved is one commit and the files hold its new place | AC-B-02-1 (structure) | The repository cloned in the test and read with `git` and the file system alone |
| 7 | **Real time over a repository**: Hocuspocus loads a git document from its file (or its kept Yjs state), and on each version writes the file and commits it with the version's authors; the client's editor offers the git profile in a git collection | `realtime.test.ts`: two members type in a git document; at the version, `git log` holds one commit by the first with the second as co-author | AC-C-03-1, AC-C-05-1 (git, server), AC-C-02-3 (editor), AC-D-01-1, AC-D-01-3 (commits) | The stored file equals the markdown of the git profile |
| 8 | **Attachments in the repository**: an image or file uploaded to a git document stored in the repository's `docs/assets/`, committed with the next version, served through the same routes and headers (decision-23); the sweep leaves committed files alone | `attachments.test.ts`: an image uploaded to a git document is a file of the repository after the version | The new attachment criterion of step 1 | The repository cloned shows the image beside its document |
| 9 | **The merge**: a pure function, three-way over the editor's JSON (the last commit, the change from outside, the live document): blocks changed on one side taken; a block changed on both merged by its words, as git merges lines; only words changed on both an overlap, the block then kept twice and the overlap recorded; applied to a live document as one Yjs change | `merge.test.ts`: the cases of decision-25, overlaps included | (engine of AC-C-06-1) | Property-style tests: merging a change with itself, or with nothing, changes nothing |
| 10 | **Changes from outside brought in**: a commit in the repository the system did not make is found when a document is opened and on "Check now"; each changed file merged (step 9) into its document, live or stored; a version recorded for it; whoever typed in an overlapping paragraph told; the merge editor, beside the text and blocking nothing, shows before, theirs and ours with the words changed and resolves with keep ours, keep theirs, keep both or a hand edit | `outside.test.ts`: a file changed with `git commit` outside the system while a member types in another paragraph and the same paragraph | AC-C-02-2, AC-C-06-1 | End-to-end: a file changed outside while a member types |
| 11 | **Everything else a git collection holds**: templates and the description as in a database collection (decision-25); the share page and the HTML export drawn with the git profile; the collection's export from its files; moving a document between a git and a database collection refused with a clear message until a slice decides it (FR-B-05) | `git-collection.test.ts`: a template's document in a git collection is a file; a move to a database collection refused | — | The matrix |
| 12 | **End to end and closure**: a git collection created, two members typing in one paragraph, a page closed and reopened, a file changed outside, the repository cloned and read; desktop and 360 px, by keyboard; the plan closed | The end-to-end test of the exit | AC-B-02-1, AC-C-03-1, AC-C-05-1, AC-C-06-1 (git, end to end) | `make verify`; the plan closed (AGENTS.md §12.2) |

## Decisions and questions

- decision-25 (step 2) settles the git store; it builds on decision-3 (the git command line, isomorphic-git
  refused for its lack of SSH), decision-19 (the file format), decision-21 (the git profile) and decision-2
  (changes always merge).
- The four choices above are the owner's; step 1 writes them into the requirements before any code.
- OQ-034 (who binds) and OQ-035 (deleting a collection) stay open, for S9 and a later slice.

## Risks

| Risk | Effect | What reduces it |
|---|---|---|
| The three-way merge of markdown blocks is the hard part, as legacy never had one (its pull was fast-forward only) | Text lost or doubled when a file changes outside while members type | A pure function with its own tests first (step 9), before any wiring; overlaps keep both sides, never pick one |
| A rename moves a file, and git's history of a moved file needs `--follow` | History looks cut at a rename (legacy's limit) | The identifier in the front matter is the document's identity; S4 reads history by it (AC-D-06-1) |
| Git calls are processes, slow next to SQLite | A version or a tree change waits on git | Commits off the request path where they can be (decision-3, `jobs`); measured in step 7 against NFR-003 |
| Attachments make a repository heavy | Clones slow, history large | The 10 MB limit stays; a storage quota is task-76 |
| An e-mail address in every commit is personal data that git history keeps | Cannot be erased from a pushed history | The owner's choice, written in decision-25's consequences and in FR-D-01 |

## Evidence

| # | RED | GREEN |
|---|---|---|
| 1 | — (documents) | FR-C-01 (git part: mentions as links to the member's e-mail address, images and files as links to their files), FR-B-02 (attachments in the repository), FR-D-01 (authors named with name and e-mail), UC-021 (always merging), the document file format in data-model.md, AC-C-01-2 and AC-B-02-2; approved by the owner on 2026-10-13 |
| 2 | — (a decision) | decision-25 proposed with its sources (calling git, its flaws, co-authors, images beside markdown, three-way merge); checked again at the owner's request (where images go, LFS, who commits, how others merge): `docs/assets/`, the system as committer, words merged inside a paragraph, a merge editor that blocks nothing; accepted by the owner on 2026-10-13 |
| 3 | `git-files.test.ts`: the git profile wrote a mention as a `mention:` link with the member's identifier and an image as an `attachment:` link with its identifier; then the image and the file read back as nothing, as their tokens named no node (`markdownTokenName`); `document-files.test.ts`: the module did not exist | In the git profile a mention is a link to `mailto:` its address, or the text `@Name` with no address, read back with its address; an image and a file are links to their relative path under `assets/`, written and read back with it; both only in the git profile, the full profile unchanged. The file format moved out of `export-import.ts` into `document-files.ts` (front matter, names, parsing), with `toGitBody` and `fromGitBody` turning members into addresses and attachments into paths and back; an unknown address read as its text, an unknown path kept for step 10. S3a's tests of the git profile changed with the rule (a git file's mention is an address). Tests: editor-schema 13, the server's content 102 with the export's unchanged |
| 4 | `git-store.test.ts`: the module did not exist | `packages/server/src/git/git-store.ts`: a repository per collection made with a first commit on `main`; a change (files written and removed, paths checked: relative, no `..`, never into `.git`) staged and committed in one call, its first author the author with `--author`, the others `Co-authored-by:` trailers, the system the committer through the environment, no commit when nothing changed; git run by `execFile` with an empty global configuration, no system one, an empty hooks folder, `core.fsmonitor` off and every transport refused; a queue per repository; errors carry git's message, never its arguments; git below 2.47.3 recognised as too old. Six tests on real repositories, read back with `git` itself: author, committer and co-author; a move and a removal in one commit, the working tree clean; four commits at once all landing; paths outside refused. A hook planted in `.git/hooks` and one named by the repository's `core.hooksPath` never ran; checked first that the host's git does run such a hook, so the test catches its absence. Not yet wired into the server: step 5 makes repositories with collections and checks git's version at start |
| 5 | `content.test.ts`: a git collection made as a database one (`storage` ignored), no `git_head`; a personal git collection accepted; `new-collection.test.tsx`: no Storage choice; `data-dir.test.ts`: the module did not exist | A shared collection made with `storage: git` by an administrator: its repository made first with its first commit (`Create the collection`), its `git_head` kept (migration 0021), listed and returned as git; a personal one refused (`git_shared_only`) until S9's bindings; AC-B-01-2 rewritten (the storage fixed at creation, never changed). The git store wired into the server under `<data directory>/repositories`, the committer `homelab` at `noreply@` the public host (`HOMELAB_GIT_COMMITTER_EMAIL`). The form offers Database or Git repository for a shared collection, saying what git means; a Git mark in the collections list and on the collection's page. At start, the server sets `umask 077` and closes a data directory open to others (AC-NFR-014-2, added with the owner's word of 2026-10-13), and refuses git below 2.47.3. The permissions test runs on Linux only (the server's platform, decision-8): skipped on this Windows workstation, whose WSL has no Node; it runs in the container (task-70.15). `make verify` caught a defect of step 4: the store made its isolation folder as soon as the server started, so a test's data directory removed meanwhile left an unhandled error; it is now made at the first git call. 417 tests, 1 skipped, 122 end-to-end, 4 skipped |
| 6 | `git-tree.test.ts`, 3 of 3 failed: no commit after any change (`not within two seconds`), a move into a git collection accepted; then the parent's rename named its child too (`Rename: Handbook and 1 more`), a child carried along being counted as moved | `tree-recorder.ts`: after a successful change to a git collection's tree (the routes of create, import, rename, place, status, tags, icon), the tree laid out again as the export lays it (`docs/<names>.md`, children in `<name>/`, the trash left out with what is under it) and the difference committed after the answer, one collection at a time, its author the member; each document's body kept as its file holds it, a new one's made from its content with `toGitBody`; the message from the difference (`Create:`, `Rename:`, `Move:`, `Update:`, `Trash:`, several summed up); a child carried along by its parent not named. Migration 0022 (`documents.git_path`). A member without an address committed with the committer's. Moves into and out of git collections refused now (`other_storage`), ahead of step 11, as a file would be left behind. Tests: the tree's commits, files and front matter through create, nest, rename, tags, archive, trash and restore; the repository cloned and read with git alone holding no member identifier, permission or group; the move refused |
| 7 | `git-realtime.test.ts`, 2 of 2 failed: two members typed in a git document and left, and no commit followed (`no commit "Edit: Runbook"; the last ones: Create: Runbook`); `editor.stories.tsx`, the git profile's bar offered Underline, Highlight and More | Real time loads a git document with the git profile, from its kept Yjs state or else from its file (`fromFile`, mentions read back by address), and stores its body as the git profile's markdown; each version recorded for it is committed after the version, off the editing path, by the tree recorder's queue for its collection (`Edit: <title>`), the file's body written anew with `toGitBody`, the first author the commit's author and the others `Co-authored-by:` trailers, a member with no address under the committer's. The profile is kept per open Yjs document. In the client, the editor takes the collection's profile, and the floating bar offers only the marks and formats the profile holds (a git collection: bold, italic, strike-through, code, link; no More). The test's helpers for git collections moved to `test/git.ts`, shared with `git-tree.test.ts`. Tests: the commit's author, committer and co-author, the file's body equal to the document's, the working tree clean; a git document with neither kept state nor body opened from its file; the bar's story (AC-C-02-3). AC-C-03-1 in a git collection is the same Hocuspocus merge as in a database one; its end-to-end check is step 12. The review catalogue republished (version 26). One run of the stories failed once on the More story and passed in three runs after; `make verify` passed |
