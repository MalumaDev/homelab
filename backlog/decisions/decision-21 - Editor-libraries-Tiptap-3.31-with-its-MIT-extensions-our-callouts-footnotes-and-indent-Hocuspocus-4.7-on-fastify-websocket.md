---
id: decision-21
title: >-
  Editor libraries: Tiptap 3.31 with its MIT extensions, our callouts, footnotes
  and indent, Hocuspocus 4.7 on @fastify/websocket
date: '2026-10-08 20:25'
status: accepted
---
## Context

S3a ([`docs/plans/s3a-editor-realtime.md`](../../docs/plans/s3a-editor-realtime.md), step 1, task-74.1) builds
the editor and real time. Decision-6 chose Tiptap 3 with its open-source (MIT) extensions only, our own where
none exists, `@tiptap/markdown` for markdown and one extension set shared by the browser and, headless, the
server; decision-2 chose Yjs and Hocuspocus; decision-10 chose to attach Hocuspocus to Fastify through
`@fastify/websocket`, with a short adapter of ours. What is left is the exact packages and versions for every
element FR-C-01 lists, checked at primary sources (L-002). Constraints: exact versions at least 7 days old
(decision-9, decision-16), no known advisory, markdown as the stored form (FR-C-02, AC-C-02-1), emoji drawn
as Twemoji without changing the text (FR-C-15, decision-20).

### The packages, at primary sources (npm registry and OSV, 2026-10-08)

| Package | Version, licence, released | Serves | Advisories (OSV) |
|---|---|---|---|
| `@tiptap/core`, `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit` | 3.31.4, MIT, 2026-09-30 | the editor; StarterKit holds headings, paragraphs, bold, italic, underline, strike-through, bulleted and numbered lists, code, blockquote, links | two, both fixed before 3.31.4: GHSA-cp6q-959q-f8rh (`mergeAttributes`, fixed in 3.30.4) and GHSA-j95f-988m-3j2f (ReDoS in markdown attributes, fixed in 3.30.5) |
| `@tiptap/markdown` | 3.31.4, MIT, 2026-09-30; depends on `marked` ^17 (17.0.6) | markdown in and out; each extension defines its own parsing and rendering (`createBlockMarkdownSpec`, `createInlineMarkdownSpec`); "works identically in browser and server environments" | none; `marked` has none on 17 (its latest, on 18.0.0 to 18.0.1, does not apply) |
| `@tiptap/extension-text-style` (colour), `-highlight`, `-superscript`, `-subscript`, `-text-align`, `-list` (task lists, nested), `-table`, `-code-block-lowlight`, `-mention` (with `@tiptap/suggestion`) | 3.31.4, MIT, 2026-09-30 | text colour, highlight, superscript, subscript, alignment, task lists, tables, code blocks, mentions | none |
| `lowlight` | 3.3.0, MIT, 2024-12-14; `highlight.js` ~11.11 | syntax highlighting in code blocks | none on these versions (highlight.js's are on 9 and 10) |
| `@tiptap/extension-collaboration`, `-collaboration-caret`, `@tiptap/y-tiptap` | 3.31.4 and 3.0.9, MIT | Yjs binding and other people's cursors (FR-C-03, FR-C-04) | none |
| `yjs` | 13.6.33, MIT, 2026-09-23 | the shared document (decision-2) | none |
| `@hocuspocus/server`, `@hocuspocus/provider` | 4.7.0, MIT, 2026-09-09 | sync server and client; the server's `onAuthenticate`, `beforeHandleMessage` and `onStoreDocument` hooks carry FR-C-12 and FR-C-05 | none |
| `@fastify/websocket` | 11.3.1, MIT, 2026-09-18 (11.3.2 and 11.3.3, 2026-10-03, are 5 days old: 11.3.2 "handle socket errors during upgrade hooks", 11.3.3 a type fix; no advisory) | the socket on Fastify's port (decision-10) | one, on 5.0.0 only; `ws` resolved at 8.22.0 (2026-09-26), past every `ws` advisory (the last fixed in 8.21.0) |

### Elements with no MIT extension

- **Callouts**: Tiptap has none in MIT (its Details extension is a collapsible block, not a callout). Ours: a
  block node with a kind (note, tip, warning), written in markdown as GitHub's alerts (`> [!NOTE]`), which
  GitHub, GitLab and Obsidian render, so a git collection's files read well outside the system (FR-B-02).
- **Footnotes**: `tiptap-footnotes` 3.0.1 (MIT, Buttondown, 2025-11-28, 80 stars, 2 open issues) does not
  say anything about markdown or collaboration in its README. Ours instead: a reference node and a list of
  definitions, written as markdown's `[^1]` and `[^1]: …` (GitHub-flavoured), with `@tiptap/markdown`'s own
  tokenizer API.
- **Indent**: no MIT extension. Ours: an indent level on paragraphs and headings. Markdown has no indent, so
  it is kept as an attribute in the markdown that the shared schema reads back, in the form step 2 settles
  and tests (AC-C-02-1).

### Elements that markdown cannot write plainly

Underline, text colour, highlight, superscript, subscript, alignment and indent have no markdown syntax.
`@tiptap/markdown` lets each extension write its own form; step 2 writes them as inline HTML (`<u>`, `<sup>`,
`<sub>`, `<mark>`, `<span style="color: …">`) or attributes, and its tests prove each one comes back
identical, so nothing is lost (FR-C-02).

### Emoji in the editor (FR-C-15)

Tiptap's emoji extension replaces typed emoji with nodes of its own, changing the text. Instead, a
ProseMirror decoration of ours draws each emoji as its Twemoji image (decision-20 point 7) without touching
the document, so copying and markdown keep the character.

### What is said about maturity

Tiptap's documentation calls `@tiptap/markdown` "a early release" that "can be subject to change" (tiptap.dev,
Markdown). Its tests in step 2 are the guard: a change in a later release that breaks a round trip fails
`make verify` before the release is taken.

### The deeper check (owner, 2026-10-08)

The owner asked for a deeper check. Three strands, at primary sources; the markdown one also ran a round trip
of 3.31.4 headless in Node.

**Markdown (`@tiptap/markdown` 3.31.4).** First released in 3.7.0 (2025-10-14); its changelog fixes round-trip
losses in nearly every minor release (blank lines lost on every cycle until 3.29.0, backslash escapes dropped
until 3.25.0); 40 markdown issues open, 17 of them round-trip losses (among them #8341 unsafe code fences,
#8432 mention labels with quotes cut, #8316 tokenizers registered on marked's global instance, so documents
parsed on one server can affect each other); the documentation still says "early release"
([CHANGELOG](https://github.com/ueberdosis/tiptap/blob/main/packages/markdown/CHANGELOG.md),
[issues](https://github.com/ueberdosis/tiptap/issues), [docs](https://tiptap.dev/docs/editor/markdown)). The
round trip found:

- identical: headings, paragraphs, bold, italic, underline (`++u++`), strike-through, hard breaks, escaping,
  nested task lists, mentions, a code block's language;
- **dropped without a word**: text colour, superscript, subscript and alignment have no markdown form at all;
  highlight keeps no colour and fails on text holding `=`; an unknown node becomes an empty string
  (`MarkdownManager.ts`);
- **tables**: GFM only; several blocks in a cell are joined with `<br>`, colspan and rowspan dropped, a header
  column lost (`extension-table/src/table/utilities/markdown.ts`);
- **HTML inside markdown** is parsed only where `window.DOMParser` exists: on the server it stays literal text,
  so the server and the browser would read the same file differently. `@tiptap/html` makes the server parse
  it with `happy-dom`, whose advisories include two remote code executions (GHSA-37j7-fg3j-429f, fixed in
  20.0.0; GHSA-96g7-g7g9-jxw8) and three more since (OSV, 2026-10-08): not a parser to run on what members
  write;
- code blocks holding three backticks and links with `(` or quotes do not come back.

Alternatives: `tiptap-markdown` 0.9.0 asks users to "prefer using the official extension" and is no longer
maintained ([README](https://github.com/aguingand/tiptap-markdown)); `prosemirror-markdown` 1.13.8 (2026-09-21)
is mature but CommonMark only, every other element written by hand outside Tiptap's extension model.

**Real time (Hocuspocus 4.7.0).** 4.0.0 on 2026-04-23, then about a release a month
([releases](https://github.com/ueberdosis/hocuspocus/releases)); 24 issues open. Read in the 4.7.0 source:

- read-only is set in `onAuthenticate` through `connectionConfig.readOnly` (the hooks page still shows the old
  `connection.readOnly`); a read-only connection's updates are refused (`MessageReceiver.ts`);
- `beforeHandleMessage` runs before every message (`Connection.ts`): it can check the member's current right
  and make the connection read-only, so an edit right taken away stops the next change (FR-C-12); `onChange`
  runs after the change and cannot refuse it;
- **the client is not told**: a refused update answers only `SyncStatus(false)`, and a close reaches the
  provider with code 1000; we tell it ourselves with a stateless message, and the editor turns read-only and
  drops what was refused;
- awareness is not gated by read-only, so presence can be spoofed: `beforeHandleAwareness` (4.1.0) sets the
  name and the agent mark from the session;
- persistence: `store` receives the whole state, debounced 2 s, at most 10 s; when the last client leaves a
  pending store runs; `beforeUnloadDocument` still has the document, `afterUnloadDocument` does not;
- **open bug #1169** (verified on 4.7.0): a late unload can drop a newer copy of the same document, and two
  copies then overwrite each other's stores; reduced by keeping `onDisconnect` and the unload hooks
  synchronous (better-sqlite3 is), and a test that reproduces it;
- #1171: the idle timeout closes clients that send nothing; awareness, renewed every 15 s, keeps them open;
- writers on the server (`openDirectConnection`) bypass `beforeHandleMessage`: our code checks first (S8);
- advisories fixed before 4.7.0: GHSA-8v8m-xjrm-95h6 (read-only bypass, before 4.1.1), GHSA-xwhh-v746-pj9m
  (pre-authentication queue, before 4.3.0); none on yjs, y-protocols, lib0, crossws;
- no Fastify example (Express, Koa, Hono, Bun, Deno); `@fastify/websocket` asks message handlers to be attached
  synchronously, or messages are lost;
- alternatives without permission hooks (the y-websocket server) or less active (y-sweet, last pushed
  2025-12-04): decision-2 stands.

**Extensions and licences.** Tiptap moved several former Pro extensions to MIT on 2025-06-06 (Details, Emoji,
DragHandle, UniqueID, TableOfContents…)
([blog](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap)); the pricing page sells cloud
features only ([pricing](https://tiptap.dev/pricing)). None of FR-C-01 needs Pro; none of callouts, footnotes or
indent exists in MIT. StarterKit 3 already holds Link and Underline, and its UndoRedo must be off with
Collaboration ([StarterKit](https://tiptap.dev/docs/editor/extensions/functionality/starterkit),
[Collaboration](https://tiptap.dev/docs/editor/extensions/functionality/collaboration)); text colour is in
`@tiptap/extension-text-style`; task items nest with `nested: true`. **The mention suggestion has no
accessibility code**: its list is ours, as a combobox and listbox. `lowlight` has not been released since
2024-12-14 and holds highlight.js at 11.11; it works and has no advisory. `tiptap-footnotes` 3.0.1 has one
maintainer and says nothing of markdown. Open upstream: #7543 (React 19 and node views remounted), #8407 (the
editor's `role="textbox"` lost after `setOptions`).

### What this changes

Markdown can stay the stored form (FR-C-02, FR-B-02) only if we write the form of every element it lacks, and
read it back without a DOM. Three ways, for the owner:

| Way | What it is | Cost | Requirements |
|---|---|---|---|
| **A** (proposed) | Markdown stays the stored form. What it lacks is written as a few HTML tags (`<u>`, `<sup>`, `<sub>`, `<mark data-color>`, `<span data-color>`, `<p data-align data-indent>`), and a table GFM cannot hold as an HTML `<table>`; all read back by tokenizers of ours, never by a DOM, so the server and the browser read the same file the same way | About a day more in step 2: forms and tokenizers for six marks and attributes and for HTML tables, overrides for code fences and links; the round-trip test of every element gates every update | Unchanged |
| B | The Yjs state (or ProseMirror JSON) is the stored form; markdown made from it for exports, share links, search and git | Least code in S3a | FR-C-02 and FR-B-02 change: a git collection's files lose what markdown lacks, and a change made outside can no longer be trusted to hold it |
| C | FR-C-01 loses what markdown lacks: text colour, highlight colours, superscript, subscript, alignment, indent, tables beyond GFM | Least code overall | FR-C-01 and AC-C-01-1 change |
| **E** | The editor's state is the stored form, as B; markdown is made from it. In a git collection the editor offers only what plain markdown writes, so its files stay faithful and editable outside | Little in S3a; S3b simpler | FR-C-02 (the stored form), FR-C-01 (git collections' elements) |

### A second look, and the owner's choice (2026-10-08)

A further search found no published solution: the custom tokenizer API (Beta) and its helpers
(`createBlockMarkdownSpec`, `createInlineMarkdownSpec`) are the intended way to build it
([custom tokenizer](https://tiptap.dev/docs/editor/markdown/advanced-usage/custom-tokenizer),
[utilities](https://tiptap.dev/docs/editor/markdown/api/utilities)); #8152 (tables with merged cells flattened)
was worked around by its reporter with an override of their own, and no fix exists; #8316 has a pull request
(#8317, open) that gives each editor its own `marked`, and meanwhile an instance can be passed. Way A was
estimated again: the marks are small with the helpers, but a reader of HTML tables holding blocks in cells
is the largest part; one to two weeks with its hardening, not the day first written, and code of ours parsing
what members write. Products built on ProseMirror or Tiptap keep the editor's JSON or Yjs state and make
markdown from it (BlockNote: markdown export "lossy",
[formats](https://www.blocknotejs.org/docs/foundations/supported-formats); Docmost and Outline as described by
secondary sources, not checked in their code). The owner chose **way E** on 2026-10-08; FR-C-01, FR-C-02 and
FR-B-19, scope C1, UC-010 and AC-C-02-3 changed first (AGENTS.md §8).

## Decision

Accepted by the owner on 2026-10-08, with way E, after the deeper check; MDX as the files' form was weighed
and left aside (not plain markdown: `<` and `{` must be escaped, HTML refused, JavaScript expressions, no
Tiptap support, [mdxjs.com](https://mdxjs.com/docs/what-is-mdx/)).

1. **Tiptap 3.31.4**: `@tiptap/core`, `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit` (with Link and
   Underline; its UndoRedo off, Collaboration's undo instead), `@tiptap/markdown`, `@tiptap/suggestion`, and the
   extensions `text-style`, `highlight` (several colours), `superscript`, `subscript`, `text-align`, `list` (task
   items nested), `table`, `code-block-lowlight`, `mention`, `collaboration`, `collaboration-caret`;
   `@tiptap/y-tiptap` 3.0.9; `lowlight` 3.3.0 with its common grammars. All at exact versions, all moved together.
2. **The stored form is the editor's state** (way E, FR-C-02): the Yjs state (`yjs_state`) through Hocuspocus,
   and from it the editor's JSON (`documents.content`), from which versions are taken; both lossless.
   **Markdown is made from it** (`documents.body`) for exports, share links' text, search and agents, by
   `@tiptap/markdown` on its own `marked` instance (#8316); what markdown cannot write keeps its text. Markdown
   is read back only where it comes from outside: imports (decision-19), agents (S8) and git files (S3b), with
   the elements markdown writes. No `happy-dom` and no `@tiptap/html` on the server.
3. **Two profiles of one extension set** in `packages/editor-schema`: the full one, and the git one with only
   what plain markdown writes (FR-C-01), whose round trip through markdown is identical; the code-fence, link
   and mention-label losses of `@tiptap/markdown` are overridden in the git profile, where they matter.
4. **Our own extensions**: callouts (GitHub alerts, `> [!NOTE]`), footnotes (`[^1]`, GitHub-flavoured), indent
   (Tab and Shift-Tab outside lists, full profile only), the Twemoji decoration (FR-C-15), and the mention list
   as an accessible combobox; each with its markdown form where it has one, and its tests.
5. **Yjs 13.6.33 and Hocuspocus 4.7.0** (`@hocuspocus/server`, `@hocuspocus/provider`), on Fastify through
   **`@fastify/websocket` 11.3.1** (11.3.3 once 7 days old, 2026-10-10), message handlers attached
   synchronously; `ws` at 8.22.0 or later (every advisory fixed by 8.21.0). The hooks relied on:
   `onAuthenticate` (`connectionConfig.readOnly` for readers), `beforeHandleMessage` (the current right on every
   message; read-only and a stateless message to the client when it is gone), `beforeHandleAwareness` (name and
   agent mark from the session), the database extension's `fetch` and `store` (the Yjs state, the JSON and the
   markdown made from it), `onStoreDocument` and `beforeUnloadDocument` (versions, FR-D-02). Not `onChange`
   for permissions, not `afterUnloadDocument` for versions. Markdown turned into the Yjs state with
   `@tiptap/y-tiptap`'s own functions, so one Yjs binding is used.
6. **Tests that go first**, in step 3: an edit right taken away mid-session stops the next change and the
   client is told; the unload race of #1169 does not leave two copies.

## Consequences

- Nothing the editor expresses is lost in a database collection (AC-C-02-1); markdown made from it holds what
  markdown writes (AC-C-02-3), as other ProseMirror-based products do; no HTML parser of ours.
- Exports (decision-19) and share links' text lose colours, alignment, indent and merged cells, keeping their
  text; an export imported again does not bring them back.
- A git collection offers fewer elements, and its files are plain markdown, faithful both ways (FR-B-02); S3b
  works on the git profile only.
- Every FR-C-01 element has an MIT extension or one of ours; no Tiptap Pro extension is used (decision-6).
- Extensions of ours to write and keep (callouts, footnotes, indent, the Twemoji decoration, the mention list),
  each with its tests; the client's notice of a lost edit right and presence taken from the session (steps 3
  and 4).
- #1169 is open upstream: our test pins it, and its fix is taken when released.
- `@tiptap/markdown` may change between releases; the git profile's round-trip tests catch it.
- The editor's packages are a chunk loaded with a document's page, not with the shell (task-61).
