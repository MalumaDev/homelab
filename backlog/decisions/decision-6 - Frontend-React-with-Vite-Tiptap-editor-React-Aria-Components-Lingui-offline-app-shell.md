---
id: decision-6
title: >-
  Frontend: React with Vite, Tiptap editor, React Aria Components, Lingui,
  offline app shell
date: '2026-10-03 15:12'
status: accepted
---
## Context

G3 decision 6 (`.agent/decisions-pending.md`), after decision-1 (TypeScript), decision-2 (Yjs,
Hocuspocus, y-indexeddb) and decision-4 (search). It settles the choices listed in
`docs/engineering/frontend.md` §8 that name a technology.

Requirements:

- the editor's elements (FR-C-01), stored as markdown without loss (FR-C-02), edited in real time
  through Yjs (FR-C-03, decision-2), with **the same schema on the server** (decision-1);
- the app keeps working offline for the offline set (FR-C-07, FR-C-13): the documents are in
  IndexedDB (decision-2), but the app itself must also load without a connection;
- every text in Italian and English, a missing translation failing the checks, misspelt keys
  caught before release (FR-G-13, NFR-021, `frontend.md` §4);
- WCAG 2.2 AA, verified (NFR-020); the last two versions of the main browsers, from 360 px (NFR-050);
- a self-contained client: no shared company UI packages exist (`frontend.md` §5).

The legacy client used React, Tiptap with Yjs, shadcn/ui on Radix and Tailwind (LD-001).

### Options, checked on 2026-10-03

**Rich-text editor**

| Option | For | Against |
|---|---|---|
| Tiptap 3 (on ProseMirror) | Most polished Yjs integration; an official open-source markdown extension with round-trip support; MIT core, collaboration and collaboration-caret extensions (checked in the packages' licence files, v3.31); works headless on the server with the same extensions (decision-1); from the Hocuspocus team (decision-2); used by the legacy project | Some features (its comments, versioning, AI) are paid Pro extensions; we do not use them |
| BlockNote (on Tiptap) | Notion-like blocks and menus out of the box | Block model imposed on the content; a layer over Tiptap we would also depend on |
| Lexical (Meta) | Fast | Markdown needs custom work; its Yjs binding allows one editor per Yjs document; not ProseMirror, so not the schema of a Tiptap server |
| Plate / Slate | Flexible | Yjs through a third-party binding; no server-side schema reuse with ProseMirror |

**Framework**: React, Vue and Svelte all have Tiptap bindings. React has by far the widest ecosystem
(accessibility primitives, translation libraries, testing) and is what the legacy client used; Vue
and Svelte would mean fewer ready-made accessible components.

**Accessible components**

| Option | For | Against |
|---|---|---|
| React Aria Components (Adobe) | The strictest ARIA patterns, screen-reader-tested; built-in internationalisation (locale-aware keyboard, dates, numbers); maintained by Adobe | More to style ourselves |
| Base UI (MUI; v1 in 2026) | Unstyled, accessible, MIT; maintained by a company; shadcn/ui can be built on it | Younger; less internationalisation built in |
| Radix (legacy, under shadcn/ui) | Widely used, stable; maintained by WorkOS, with commits in 2026 | Slower updates since its acquisition; shadcn/ui defaults to Base UI for new projects since July 2026; WCAG AA not guaranteed for every component |

**Translations**

| Option | For | Against |
|---|---|---|
| Lingui | ICU message format (the translators' standard); messages extracted from the code and compiled; `lingui extract` prints missing translations per language and `lingui compile --strict` fails on any (NFR-021); small runtime | Macros in the build |
| react-i18next | The most used | Its own plural format; type-safe keys need extra setup |
| FormatJS (react-intl) | ICU | Larger runtime; extraction is separate tooling |
| Paraglide | Smallest bundles | Newer, smaller community |

**Offline app shell**: a service worker that caches the application's files; `vite-plugin-pwa`
(Workbox) is the usual way with Vite and is maintained.

## Decision

Accepted by the owner on 2026-10-03:

1. **React** with TypeScript (decision-1), built with **Vite**.
2. **Tiptap 3** is the editor, with its open-source extensions only (MIT): the collaboration
   extension over Yjs and Hocuspocus (decision-2) and `@tiptap/markdown` for markdown. The same
   extension set is one shared module used by the browser and, headless, by the server (decision-1).
   Comment anchors (FR-E-01, FR-E-04) and other missing pieces are our own extensions; no paid Pro
   extension is used.
3. **React Aria Components** are the accessible base of our own components, styled with
   **Tailwind CSS** and design tokens (NFR-020); the component catalogue question stays open
   (`frontend.md` §7, owner: decided later).
4. **Lingui** for translations: ICU messages in Italian and English, English by default; the check
   fails on any message missing in either language (FR-G-13, NFR-021). Dates and numbers through the
   browser's `Intl`.
5. A **service worker** built with `vite-plugin-pwa` caches the app so that it opens offline
   (FR-C-07); documents themselves come from IndexedDB (decision-2).

## Consequences

- `docs/engineering/frontend.md` §8 is filled from this decision once accepted; the import-boundary,
  lint and formatting choices are smaller decisions at implementation.
- Server-state caching and routing libraries are chosen at implementation (small decisions), within
  React and Vite.
- The legacy design brief (`frontend.md` §7) is not decided here: it is input to the design
  iteration that precedes the first screens (`frontend.md` §6).
- Not chosen: BlockNote, Lexical, Plate (see above); Vue and Svelte (smaller ecosystem for
  accessibility and translations); Radix (slower updates, AA not guaranteed), Base UI (younger, less
  i18n);
  react-i18next, FormatJS, Paraglide (see above).

Sources (2026-10-03): editors compared (liveblocks.io/blog/which-rich-text-editor-framework-should-you-choose-in-2025,
pkgpulse.com/guides/tiptap-vs-lexical-vs-slate-vs-quill-rich-text-editor-2026,
velt.dev/blog/best-rich-text-editors-react-comparison); Tiptap markdown
(tiptap.dev/blog/release-notes/introducing-bidirectional-markdown-support-in-tiptap); Tiptap open
source and Pro (tiptap.dev/open-source-to-platform, tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap);
frameworks (resumelens.org/blog/react/react-vs-vue-vs-svelte-2026); headless components
(blog.logrocket.com/headless-ui-alternatives/, untitledui.com/blog/base-ui-vs-react-aria,
pkgpulse.com/guides/react-aria-vs-radix-primitives-2026, infoq.com/news/2026/02/baseui-v1-accessible/);
translations (tolgee.io/blog/react-i18n-libraries-comparison, pkgpulse.com/guides/best-i18n-libraries-react-2026);
offline app shell (docsearch.algolia.com/mcp/docs/repo/vite-pwa/vite-plugin-pwa); Radix maintenance
(github.com/radix-ui/primitives, shadcndeck.com/blog/radix-vs-base-ui); Lingui CLI (lingui.dev/ref/cli).
