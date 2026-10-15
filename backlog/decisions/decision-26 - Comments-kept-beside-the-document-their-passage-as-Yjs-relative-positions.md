---
id: decision-26
title: 'Comments kept beside the document, their passage as Yjs relative positions'
date: '2026-10-15 15:37'
status: accepted
---
## Context

S5a ([`docs/plans/s5-working-together.md`](../../docs/plans/s5-working-together.md), step 2, task-97.2) builds
comments (FR-E-01 to FR-E-04, FR-E-16). The owner settled on 2026-10-15 that comments are kept beside the
document, never in its text, versions, file or exports (FR-E-01), that a comment shows the words it was made on
(FR-E-04), and that a reader comments (FR-A-10). Left to this decision: how a comment's passage is held so that
it follows the text while others type, and how pages learn of new comments.

What others do, checked on 2026-10-15:

- A **mark in the document's text** carrying the thread's identifier: Tiptap's Comments extension
  ([docs](https://tiptap.dev/docs/editor/extensions/functionality/comments), an `inlineThread` mark, threads on
  Tiptap's hosted service); Outline ([its `comment` mark](https://github.com/outline/outline/blob/main/shared/editor/marks/Comment.ts),
  written to markdown as nothing); BlockNote ([comments](https://www.blocknotejs.org/docs/features/collaboration/comments),
  a mark, its `YjsThreadStore` keeping threads in the same Yjs document, which it says needs write access to
  comment); and the legacy (`legacy:shared/content-extensions.ts:46-67`, written into its markdown files as
  `{anchor:id}...{/anchor}`, `legacy:shared/markdown-io.ts:330-333`, orphaned marks left in place).
- **Data beside the document**, its range as Yjs relative positions, which y-prosemirror recommends for
  "cursors, comments, annotations" ([README](https://github.com/yjs/y-prosemirror)); a position whose text is
  gone resolves to `null`.

For this system a mark fails three ways: a reader's connection is read-only (FR-C-12), so a reader could not
write it; a mark changes the text, so commenting would record versions (FR-D-01), show in differences
(FR-D-04) and travel with a restore (FR-D-05); and a git file is the document (decision-25) with no place for it,
so a git document opened from its file would lose every passage, as Outline's markdown loses them. Threads kept
inside the Yjs document (BlockNote's store) fail the first: any writer could change any comment, and no reader
could add one.

Libraries, already in the product: `yjs` 13.6.33 (the latest), whose relative positions are part of its stable
API; `@tiptap/y-tiptap` 3.0.9 (3.0.10 out; Tiptap's maintained fork of y-prosemirror v1, released through
2026, a direct dependency of `client` and `editor-schema`), which converts between an editor position and a
relative position (`absolutePositionToRelativePosition`, `relativePositionToAbsolutePosition`). Yjs's next line
(`@y/prosemirror` 2.0.0-0) is a pre-release and renames these functions.

## Decision

Accepted by the owner on 2026-10-15.

1. A comment is a row of `comments` beside its document (document, thread, author, text, the words it was made
   on, its passage, created, deleted, resolved), its reactions rows of `comment_reactions`. Nothing of a comment
   enters the document's Yjs state, JSON, markdown, versions, git file or exports.
2. A comment on a passage holds two Yjs relative positions, its start and its end, encoded by Yjs
   (`encodeRelativePosition`) and stored as given. The browser makes them from the editor's selection in its
   copy of the shared document, which a reader has too, with `@tiptap/y-tiptap`; the server keeps them as
   opaque bytes, bounded in size, and never resolves them.
3. Where the comment is drawn, the browser resolves both positions in the synced document on every change and
   marks the passage with an editor decoration, not a mark. A passage whose positions resolve to nothing, or to
   the same place, is detached (FR-E-04), and shown on the document with the words it was made on, at most 500
   characters of them. Detached is what the browser sees, never stored: measured on 2026-10-15 with
   Yjs 13.6.33, the whole passage deleted, its two positions meet (detached); the deletion undone, they come back
   to its words, as Yjs follows restored text; part of it deleted, the passage is what is left; all the text
   replaced, detached; a whole paragraph removed resolves to nothing (y-prosemirror's README), detached.
4. A passage holds while its text's Yjs items do: typing around it, a merge of an outside change and a restore
   (which keep unchanged blocks) leave it. When a document's Yjs state is made anew, a git document opened from
   its file with none kept or an archive imported, its passages detach; they are not searched for again.
5. Comments change through the server's routes only (FR-E-03 checked there). After a change the server sends a
   short message on the document's real-time connection (Hocuspocus's stateless message), and every page open on
   it reads the comments again; a page that misses it reads them when it opens.
6. The positions are resolved only once the document is synced (Hocuspocus's `synced`), never against a partial
   state.

## Consequences

- No new library; one table pair, a decoration plugin, and routes (S5a steps 3 to 5).
- A reader comments with a read-only connection; commenting records no version and changes no file.
- Passages detach when a document's Yjs state is made anew; the comment and its words stay (FR-E-04).
- A future move to `@y/prosemirror` renames the two conversions; the stored positions are Yjs's own encoding and
  stay readable.
- Rejected: a mark in the text (Tiptap, Outline, BlockNote, the legacy), threads inside the Yjs document
  (BlockNote's store), absolute positions mapped by the editor alone (lost as soon as another member types).
