---
id: decision-21
title: >-
  Editor libraries: Tiptap 3.31 with its MIT extensions, our callouts, footnotes
  and indent, Hocuspocus 4.7 on @fastify/websocket
date: '2026-10-08 20:25'
status: proposed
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

## Decision

Proposed:

1. **Tiptap 3.31.4**: `@tiptap/core`, `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`,
   and the extensions `text-style`, `highlight`, `superscript`, `subscript`, `text-align`, `list`, `table`,
   `code-block-lowlight`, `mention` with `@tiptap/suggestion`, `collaboration` and `collaboration-caret`;
   `@tiptap/y-tiptap` 3.0.9; `lowlight` 3.3.0. All at exact versions (decision-9).
2. **Our own extensions** in `packages/editor-schema`: callouts (GitHub alerts in markdown), footnotes
   (`[^1]`), indent, and the Twemoji decoration (FR-C-15). Each with its markdown form and its round-trip test.
3. **One extension set** in `packages/editor-schema`, imported by the client and, headless, by the server
   (decision-6 point 2), so the server reads and writes the same markdown the browser does.
4. **Yjs 13.6.33** and **Hocuspocus 4.7.0** (`@hocuspocus/server` on the server, `@hocuspocus/provider` in the
   browser), attached to Fastify through **`@fastify/websocket` 11.3.1** with the adapter of decision-10;
   11.3.3 is taken once it is 7 days old (2026-10-10), for its fix to socket errors during upgrade hooks.
5. Taking a new Tiptap release is a dependency update like any other: every package of the set moves
   together, and step 2's round-trip tests must pass.

## Consequences

- Every FR-C-01 element has an MIT extension or one of ours; no Tiptap Pro extension is used (decision-6).
- Markdown stays the stored form; elements markdown lacks are written as inline HTML that the files of a git
  collection keep readable (S3b). Callouts and footnotes use syntax GitHub renders.
- Four small extensions of ours to write and keep (callouts, footnotes, indent, Twemoji decoration), each
  with its tests.
- `@tiptap/markdown` may change between releases; the round-trip tests catch it.
- The editor's packages are a chunk loaded with a document's page, not with the shell (the plan's risk on the
  client's size budget, task-61).
