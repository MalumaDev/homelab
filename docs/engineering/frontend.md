# Frontend

Status: In use from S1, 2026-10-05: §1 to §5 and §8 rest on accepted decisions (decision-6, decision-9,
decision-13 to decision-15); §6 and §7 point 1 settled by the design iteration (D, done 2026-10-07) and decision-17. Task: task-11, task-12,
task-13.

How the browser client is written. The technology is named in §8, once each decision is accepted
(AGENTS.md §11.2).

## 1. Rules already set

- **Multilingual from the first screen** (CON-007). No user-facing text is written in the code:
  every label, message and error goes through the translation layer, in every language the
  product ships: Italian and English, English by default. A missing translation fails the checks.
- **Small screens, not one large component** (KP-002). A screen is composed of parts that each do
  one thing and can be tested alone.
- **Works offline for editing** (CON-003). What the client does when the connection drops and
  comes back is designed with the screens, not added later.
- **Shows only what the user may do** (CON-005). A user who can read but not edit a document sees
  no edit controls; the server still checks every request.
- **Accessible: WCAG 2.2 AA, verified rather than assumed** (owner, 2026-10-02). Automated checks
  run in component and end-to-end tests, and a keyboard and screen-reader walkthrough is done at
  each milestone. Focus is always visible, targets are at least 24×24 px, and colour is never the
  only signal. A control that is replaced when pressed (Add tags, Create public link) moves the focus to
  what comes next, never leaving it on the page, and a story presses it by keyboard (S2b step 13); a
  button whose content is swapped in when it loads ignores the pointer on that content (L-016).

## 2. Structure

- **Folders are features** (for example the document tree, the editor, search, sharing,
  administration), not file types. There is no `utils/` folder: code lives with its owner.
- **A view renders only what it is given.** A view takes its data as input and reads no server,
  route or browser storage; a container reads them and passes them down. Every state of a view
  (empty, loading, error, read-only, editable) has a component test.
- **Test-only code** (fixtures, mocks) lives apart, is never imported by the product, and a check
  keeps it out of the production build.

## 3. Talking to the server

- **One access layer** for every request (`packages/client/src/api/`): it reads the error shape and the
  request ID, and stops calling a server of a newer release (NFR-044). No screen calls the server any
  other way.
- **A failure has one shape:** status, code and the violations, built from the server's error
  response, never a raw body.
- **One place shows errors:** the message and the request ID, never a stack trace.
- **An absent value stays absent:** it is never replaced by a made-up default such as `0`.

## 4. Languages

- A misspelt translation key is a compile-time error, not a blank label.
- A test checks that every language has the same keys.
- Dates and numbers are formatted for the user's language.
- The page declares its current language (`<html lang>`), and follows it when it changes.

## 5. Dependencies

- The client is self-contained: there are no shared company UI packages to reuse (owner,
  2026-10-02).
- Exact versions; each upgrade is its own change.
- Known vulnerabilities are checked in `make verify`.
- A size budget for the production build.

## 6. The interface is agreed with the owner

- Before the first real screens, a design iteration produces a visual direction and interactive
  mockups of the key screens: the document tree and view, the editor, search, sharing and
  administration.
- Views are built from the agreed mockups first; containers are wired afterwards.
- **Agreed** (owner, 2026-10-07): direction A (decision-17, `docs/design/tokens.css`) and the clickable
  prototype `docs/design/shell.html`: shell, home and tree, document and editor, search and sharing, roles,
  git and credentials, administration. It is the reference for every slice's views: its layout, states and
  copy, not its code, which is a throwaway mockup. Screens it does not show are designed in their slice with
  the same parts.

## 7. To discuss

1. A component catalogue (one page per component state), or component tests only: decided later
   (owner, 2026-10-02).

Settled since: the component catalogue, Storybook with stories as the component tests (decision-18); the visual design, direction A from the legacy brief (decision-17, `docs/design/`); offline storage and overlaps (decision-2, decision-6, FR-C-06 to FR-C-09, FR-C-13);
browsers, screen sizes and performance targets (NFR-001, NFR-002, NFR-050).

## 8. Technology

### Decided

Accepted in decision-6 (2026-10-03), within decision-1 (TypeScript) and decision-2 (Yjs, Hocuspocus,
y-indexeddb):

- **React** with TypeScript, built with **Vite**.
- **Tiptap 3**, open-source (MIT) extensions only: collaboration over Yjs, `@tiptap/markdown`; one
  shared extension module for the browser and the server. Our own extensions for comment anchors and
  what else is missing; no paid Pro extension.
- **React Aria Components** as the accessible base of our components, styled with **Tailwind CSS** and
  design tokens.
- **Lingui** for translations (ICU), `lingui compile --strict` in the checks (NFR-021); dates and
  numbers through `Intl`.
- A **service worker** (`vite-plugin-pwa`) so that the app opens offline (FR-C-07).
- Node.js 26 LTS and pnpm 12 (decision-16), exact pins, 7-day minimum release age, install scripts only where
  allowed, `pnpm audit` in `make verify` (decision-9).

- TypeScript 7, oxlint with type-aware rules and per-directory import boundaries, Prettier; every
  file-scanning check fails when it scans nothing (decision-13).

- TanStack Router with file-based routes, TanStack Query persisted to IndexedDB for the offline set;
  sign-out clears the device (decision-14).

- The API contract: Zod 4 schemas shared with the server; the client imports their types only, through
  the `api` module, and does not validate responses again (the server does, NFR-016); no generated
  client; a release-version guard asks a stale tab to reload (NFR-044) (decision-15).

- The visual direction: the tokens of `packages/client/src/ui/tokens.css` (the copy agreed in D stays in
  `docs/design/tokens.css`), Tailwind CSS over them in `app.css`, system font stacks, `lucide-react` icons;
  the accent colour set by an administrator within AA contrast (FR-G-16) (decision-17). Tailwind's Vite
  plugin generates the utilities; React Aria's states are styled through their data attributes
  (`data-selected:`, `group-data-selected:`, `group-data-focus-visible:`), since no React Aria plugin for
  Tailwind is installed and `selected:` alone generates nothing. A row dragged by a handle only (FR-B-22,
  FR-B-23): React Aria drags the whole row with the mouse and sets `pointer-events: none` on its drag button,
  and WebKit starts no drag from inside a button; so the keyboard drags through React Aria's drag button,
  the mouse through a plain grip laid over it, and the list refuses a drag that did not begin on a grip
  (S2b step 2). A list the editor opens ("/", "@") is React Aria's ListBox for its roles, the focus kept in
  the text whose keys drive it, the active option announced through `aria-activedescendant` (S3a step 4).
  Class lists shared by several views live
  in `ui/styles.ts`; values that are not words of the interface live in `.ts` files, so that the
  translation lint keeps checking every word of the `.tsx` views (S2a steps 9 and 10).

- Storybook 10 as the component catalogue, development only: a story per state of a view is its component
  test, run by Vitest in the browser with axe; the catalogue's static build is the owner's review page
  (decision-18). Every change to how the interface looks, a token or a style as much as a new screen, updates
  the stories that show it and republishes the review catalogue in the same step (owner, 2026-10-08).

### Still open

Nothing.
