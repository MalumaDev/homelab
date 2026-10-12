---
id: decision-24
title: >-
  The document drawn from its JSON: @tiptap/static-renderer for the share page
  and the HTML export, print styles for paper
date: '2026-10-12 21:20'
status: accepted
---
## Context

S3a step 8 ([`docs/plans/s3a-editor-realtime.md`](../../docs/plans/s3a-editor-realtime.md), task-74.8) draws a
document from the editor's JSON, so that nothing markdown lacks is lost (FR-C-02): the share link's page
(FR-A-16, AC-B-24-3, AC-C-15-1), a document exported as one HTML file with its images inside and no script
(FR-B-24, AC-B-24-1), and printing with a layout for paper (AC-B-24-2). Today the share page shows the
markdown as plain text. The plan asks for one renderer, through the shared schema (`packages/editor-schema`,
decision-21), without a DOM, so that the server can make the export.

**What decision-21 already rules out**: `@tiptap/html`, which renders through `happy-dom` on the server,
whose advisories include remote code execution (decision-21, point 2).

**Options, checked 2026-10-12:**

1. **`@tiptap/static-renderer` 3.31.4** (2026-09-30, MIT, Tiptap's own package, the release line of every
   Tiptap package here; no dependencies of its own, `@tiptap/core`, `@tiptap/pm`, React as peers;
   [docs](https://tiptap.dev/docs/editor/api/utilities/static-renderer)). It builds the schema from the
   extensions and runs each one's `renderHTML`, with no editor and no DOM, into an HTML string
   (`renderToHTMLString`), React elements (`renderToReactElement`) or markdown; `nodeMapping` and `markMapping`
   replace how one node or mark is drawn; `unhandledNode` and `unhandledMark` take what the schema lacks.
   Its [changelog](https://tiptap.dev/docs/resources/changelog/static-renderer): text and attribute values
   escaped in the HTML string since 3.22.5; merged cells drawn by the React renderer since 3.30.0; unknown
   nodes and marks sent to the fallbacks instead of throwing since 3.27.2. An open report of empty elements
   written self-closing ([tiptap#8130](https://github.com/ueberdosis/tiptap/issues/8130), `<audio>`) was
   checked on 3.31.4 in a scratch copy, outside the repository: an empty paragraph is `<p></p>`; text holding
   `<script>` and an attribute holding a quote come out escaped; a `javascript:` link comes out with an empty
   `href` (the Link extension's own check); a cell's `colspan` is kept; an unknown node reaches
   `unhandledNode`. Its limits: what plugins or decorations add is not drawn (here, the Twemoji decoration),
   and attributes set by plugins are missing (none here).
2. **ProseMirror's `DOMSerializer` over a DOM made on the server** (`linkedom`, `jsdom`): the same output from
   the same `renderHTML`, with a second DOM implementation on the server to keep safe, the risk decision-21
   avoided.
3. **Our own serializer** of the `renderHTML` arrays to a string (some sixty lines): no dependency, but our
   own escaping, void elements and table column groups to maintain, and no React output for the share page,
   which would then insert an HTML string into the page.
4. **The editor itself, read-only, in the browser** for the share page, its `getHTML()` for the export: every
   share-link viewer loads the editor (a 250 KB chunk) and its connection code; the export could not be made
   by the server.

**Printing** needs no renderer: the document page is printed by the browser, with print styles that hide
everything but the title and the text.

## Decision

Accepted by the owner on 2026-10-12.

1. **`@tiptap/static-renderer` 3.31.4**, pinned exactly and moved with the other Tiptap packages
   (decision-21 point 1), in `packages/editor-schema`, over the same profile extensions as the editor
   (full or git, by the document's collection).
2. **The share link's page** draws the document with `renderToReactElement` in the browser: no HTML string is
   inserted into the page. The public share answer carries the document's JSON (`content`) beside its
   markdown. Mappings: an image's `src` is the share link's attachment address
   (`/api/public/shares/{token}/attachments/{id}`, decision-23 point 4); a file is its name, a download from
   the same address; text goes through the Twemoji drawing the editor uses (FR-C-15); a text colour is
   drawn only if it is one of the editor's colours (`var(--hue-<name>-ink)`), any other value dropped.
3. **The HTML export** is made on the server with `renderToHTMLString`:
   `GET /api/documents/{id}/export.html`, for whoever may read the document, audited, sent as a download
   (`Content-Disposition: attachment`). One file: the title, the content, the document styles and the light
   theme's tokens in one `<style>`, no script. Images are `data:` addresses of their bytes (SVG too, drawn by
   `<img>` where no script runs); a file attachment is its name and size, as it cannot be reached offline;
   emoji are Twemoji drawings as `data:` addresses, read from the client's build (`/emoji/`). The file
   carries its own policy, `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src
   data:; style-src 'unsafe-inline'">`, so that opened from a disk it fetches and runs nothing. The same
   colour rule as the share page.
4. **Printing**: a Print action on the document page calls the browser's print; `@media print` styles show
   the title and the document's text only (no sidebar, bars, buttons, comments or presence), every element
   visible, page breaks avoided inside images, tables and code; the browser saves it as PDF. No renderer, no
   server route.
5. **One test set for both renderers**: a document with every element of FR-C-01 drawn by the share page and
   by the export, compared element by element with what the editor shows (AC-B-24-1, AC-B-24-3), plus the
   payloads the spike used (script text, quoted attributes, `javascript:` links, colours outside the
   palette).

## Consequences

- One new dependency, from Tiptap itself, on the release line already pinned; the editor, the share page and
  the export draw each element from the same `renderHTML`, so an element added to the schema shows in all
  three, or fails the shared test.
- Share-link viewers load the schema and the renderer, not the editor.
- Twemoji is a decoration in the editor and a mapping in the renderers: the two are kept together by the
  shared test.
- The exported file is self-contained and inert: no script, no network, its own CSP; files attached are named
  but not inside it (images are).
- `renderToReactElement`'s output is React elements, so the share page needs no `dangerouslySetInnerHTML`; the
  export's string is made only on the server and sent as a download, never inserted into a page.
