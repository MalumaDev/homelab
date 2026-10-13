---
id: decision-25
title: >-
  The git store: the git command line with fixed arguments, one repository per
  collection, commits by the member, a three-way merge of blocks
date: '2026-10-13 15:09'
status: proposed
---
## Context

S3b ([`docs/plans/s3b-git-collections.md`](../../docs/plans/s3b-git-collections.md), step 2, task-84.2) builds git
collections (FR-B-02): every document a markdown file in a repository on the server's disk, edited in real time,
every version a commit, changes made outside merged in (FR-C-06). Already settled: the git command line, not
isomorphic-git, for its SSH (decision-3); the file format (decision-19, written in `data-model.md`, "Document
files"); the git profile and markdown read back from files (decision-21); changes always merge, overlaps told
(decision-2); and the owner's choices of 2026-10-13 written into FR-C-01, FR-B-02 and FR-D-01 (mentions as links
to the member's e-mail address, attachments in the repository, authors with name and e-mail). Left to this
decision: how git is called, where repositories live, what a commit holds, which changes are commits, trash and
attachments in files, how a change made outside is found, and the merge.

Checked at primary sources, 2026-10-13:

- **Calling git.** `simple-git`, the most used Node wrapper, has had one remote code execution after another
  through git options passed in its arguments: CVE-2022-24433, CVE-2022-25860, CVE-2022-25912 and, in 2026,
  CVE-2026-6951 (fixed in 3.36.0), each an incomplete fix of the one before; its advisories say a blocklist of
  options cannot be complete without emulating git's option parsing
  ([GitLab advisory CVE-2026-6951](https://advisories.gitlab.com/npm/simple-git/CVE-2026-6951/),
  [CVE-2022-24433](https://advisories.gitlab.com/npm/simple-git/CVE-2022-24433/)). Node's own
  `child_process.execFile` runs git with an argument array and no shell; the legacy project did so
  (`legacy:server/content/git-store.ts:46-58`).
- **Git's own flaws.** CVE-2025-48384 (a crafted `.gitmodules` writing a hook through a carriage return) is fixed
  in git 2.43.7, 2.44.4, 2.45.4, 2.46.4, 2.47.3, 2.48.2, 2.49.1 and 2.50.1
  ([GitLab](https://support.gitlab.com/hc/en-us/articles/21285978227228-Git-Security-Vulnerability-CVE-2025-48384));
  Debian trixie, the image's base (decision-8), ships `1:2.47.3-0+deb13u1`, fixed
  ([Debian security tracker](https://security-tracker.debian.org/tracker/CVE-2025-48384)). The flaws of 2026 in
  tools built on git run code through hooks a repository brings: Cursor's CVE-2026-26268 through `core.hooksPath`
  pointing at a tracked folder ([ship-safe](https://ship-safe.co/blog/cursor-git-hook-rce-cve-2026-26268)),
  GitPython's CVE-2026-87817 through a tracked hooks directory, Gitea's CVE-2026-60004 through planted hooks
  ([The Hacker News](https://thehackernews.com/2026/07/new-gitea-rce-lets-repository-writers.html)).
- **Several authors in a commit.** One `Co-authored-by: Name <address>` trailer per co-author, each on its own
  line, after a blank line
  ([GitHub Docs](https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors)).
- **Images beside markdown.** The convention editors share is Typora's: a folder `<name>.assets/` beside
  `<name>.md`, links relative; Obsidian ignores folders whose names start with a dot
  ([Obsidian forum](https://forum.obsidian.md/t/using-asset-as-attachment-folder-doesnt-work/19735)).
- **Three-way merge.** No library merges ProseMirror documents; `node-diff3` 3.2.1 (2026-06-03, MIT, no
  dependencies; [repository](https://github.com/bhousel/node-diff3)) merges two changed arrays against their
  original, reporting stable and conflicting regions. `@tiptap/y-tiptap` 3.0.9, already installed, exports
  `updateYFragment`, which turns a Yjs fragment into a given document with the smallest change, as one Yjs
  transaction that merges with live typing.

## Decision

1. **Git is called with `child_process.execFile`, from one module (`packages/server/src/git/`)**, never through a
   shell and never through a wrapper library: every argument a constant or a path, paths after `--`, nothing a
   member writes ever an option. Every call runs with `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL` an empty file,
   `GIT_TERMINAL_PROMPT=0`, and `-c core.hooksPath=<an empty folder>`, `-c core.fsmonitor=false`,
   `-c protocol.allow=never` (S9 allows `https` and `ssh` for its remotes); no submodule is ever followed. The
   server checks git's version at start and refuses below 2.47.3; the image's trixie git is that.
2. **One repository per git collection**, `<data directory>/repositories/<collection id>/`, with a working tree,
   branch `main`, made with the collection with a first commit; the database keeps, per collection, the last
   commit the system made (`collections.git_head`).
3. **One writer at a time per repository**: the module queues its calls per repository, so an index lock never
   meets a second writer; calls run off the request path where the request does not need their result
   (decision-3, `jobs`).
4. **A commit's committer is the system** (`homelab`, at `noreply@` the public address's host, a setting); its
   **author the first author of the change, its co-authors the others** as `Co-authored-by:` trailers, each with
   the member's name and e-mail address from the identity provider (FR-D-01); a member with no address is named
   with the committer's address. An agent (S8) is named as the agent acting for its member.
5. **Every version is a commit, and so is every tree change**: create, rename, move, order, tags, icon, archive,
   trash, restore; the message names the change and the document's title in English, the repository's language
   (`Edit: Runbook`, `Rename: Runbook to Handbook`). The working tree is written only by these commits: between
   two versions the live state is the Yjs state in the database (decision-3), so the working tree is always the
   last commit.
6. **Trash removes the document's file** in a commit; its content stays in the database until it is deleted for
   good, and restoring it writes the file again in a new commit. An archived document keeps its file, its front
   matter saying `archived` (decision-19 point 3).
7. **Attachments live in `<name>.assets/` beside `<name>.md`**, each named as uploaded, a number added when two
   would share a name, linked relatively from the document (FR-C-01, AC-B-02-2); they move and are removed with
   their document. A title ending in `.assets` gets a number, so a document's folder never meets an attachments
   folder.
8. **A collection's templates and description stay in the database**, as in a database collection: they are not
   documents of its tree (FR-B-02 lists the documents).
9. **A change made outside is a commit the system did not make, or a change to the working tree**: found when a
   git document is opened and on "Check now", by comparing `HEAD` with `git_head` and reading `git status`.
   Changes in the working tree are first committed by the system with the author `Outside homelab`, so the
   history keeps them apart. Each changed file is matched to its document by the `id` of its front matter; a new
   file with no `id` becomes a new document, its `id` written back in a commit; a removed file moves its document
   to the trash.
10. **The merge** is a pure function in `packages/editor-schema`: three-way over the top-level blocks of the
    editor's JSON, the base being the file at `git_head`, one side the file brought in, the other the live
    document; `node-diff3` 3.2.1 compares the blocks, each by its JSON. A block changed on one side is taken; a
    block changed on both sides is kept twice, the live one then the one brought in, and reported as an overlap.
    The result is applied to the live document with `updateYFragment`, as one Yjs change, or written to the
    stored state when no one has it open; a version is recorded for it.
11. **An overlap is told** to everyone who has the document open and to its authors since the last version: the
    bar says that a change made outside touched the same paragraphs, and both versions stand one after the other
    in the text, the one brought in marked, until someone removes one (FR-C-06; reading and undoing versions is
    S4).

## Consequences

- One production dependency, `node-diff3`, exact version (decision-9); no git wrapper.
- No option a member writes can reach git, and no hook a repository brings ever runs.
- The repository's history names people by name and e-mail address, which a pushed history cannot forget (the
  owner's choice, FR-D-01).
- The working tree is a commit, never a draft: S9's push and pull meet a clean repository.
- Merging at block level keeps both sides of a paragraph changed twice rather than merging its words: nothing is
  lost, and the member decides; a finer merge can come later without changing the files.
- A deployment without git 2.47.3 or later does not start; the image carries it.
