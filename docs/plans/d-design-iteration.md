# D: design iteration

Status: Approved by the owner on 2026-10-06; in progress. Task: task-55.

The iteration between S1 and S2 ([implementation-plan.md](implementation-plan.md), D) that
[`frontend.md`](../engineering/frontend.md) §6 requires before the first real screens: a visual
direction and interactive mockups of the key screens, agreed with the owner. It writes no product code.

**Exit:** the owner has chosen a visual direction, recorded in a decision with its design tokens, and
has agreed the mockups of the shell, the document tree and view, the editor, search, sharing and
administration; `frontend.md` §6 and §7 say what was agreed. S2 builds its views from these mockups.

## What D starts from

- **The legacy design brief** (`legacy:mockup/DESIGN.md`) [LF]: warm paper neutrals, ink text, one
  cobalt accent, a serif for titles over a system sans; quiet sidebar and top bar, the document owns the
  screen; light and dark token tables; one primary action per view, red for every destructive action;
  every control with its default, hover, focus, active, disabled, loading, error and selected states;
  sidebar as a drawer under 900 px, no horizontal scroll at 320 px; lucide icons; no emoji. The legacy
  mockups (`legacy:mockup/Knowledge Base Mockups.dc.html`) show the screens built on it.
- **Where the brief no longer fits** [ND]:
  - it names shadcn components on Radix; decision-6 chose React Aria Components with Tailwind CSS;
  - lucide is a library: adopting it, or another icon set, needs a decision (AGENTS.md §11.2);
  - its contrast has not been measured: WCAG 2.2 AA (NFR-020) is checked, not assumed;
  - its copy rules are English only; every text must also fit in Italian, often longer (FR-G-13).
- **Rules already set**: `frontend.md` §1 (accessible, offline, only what the user may do, small parts);
  NFR-050 (360 px and up); WCAG reflow at 320 px.

Whether the brief is reused (`frontend.md` §7 point 1) is the owner's choice in step 1, between it and
one alternative, side by side.

## How the mockups are made

- **Plain HTML and CSS with a little JavaScript, no build and no dependency** [ND]: one page per screen
  in `docs/design/`, sharing `tokens.css` and, from step 2, `components.css` (the controls of step 1). They switch light and dark, English and Italian, desktop
  and phone width, and the states of each screen (empty, loading, error, read-only, editable).
  Synthetic content only (AGENTS.md §9).
- **The repository holds the source**; each version is also published as a private page on claude.ai,
  so the owner can review it from any device. Feedback rounds change the files in the repository.
- **Checked as they are made**: axe-core (already installed, decision-12) on every page in light and
  dark, at 1280 px and 360 px; the contrast of every token pair in the token table. The check runs from
  the scratchpad and its result goes in Evidence: the mockups are not product code and do not join the
  test suite.
- **Not mockups of everything**: screens that later slices own and that reuse the agreed parts (audit,
  emergency access, MCP tokens, git sync, notifications, templates) are designed in their slices.

Rejected: building the mockups with React Aria and Tailwind in the client. It would let S2 reuse them,
but it is product code before the design is agreed, and each feedback round would cost a build, tests
and translations.

## Steps

Each step is one subtask of task-55 (task-55.1 to task-55.5, in step order) and one branch (`plans/d-<n>-<slug>`). A step ends when the owner
agrees its pages; then it is merged.

| # | Step | Shows | Requirements it must fit | Verification |
|---|---|---|---|---|
| 1 | **Visual direction** | Two directions side by side: (A) the legacy brief, measured and corrected for contrast; (B) an alternative. For each: colours, type, spacing, radius, focus, icons, and every control in every state, light and dark, English and Italian | NFR-020, NFR-050, FR-G-13, FR-F-10 (compact and comfortable), decision-6 | axe and contrast clean; the owner chooses; a new decision records the direction, the tokens and the icon set |
| 2 | **Shell, home and tree** | Sidebar with the collections and the document tree (personal and shared), top bar with breadcrumb, search, notifications and user menu; home with pinned, recent and created documents; command palette; phone width with the drawer | FR-B-03, FR-B-16, FR-E-09, FR-E-12, FR-E-13, FR-F-06 to FR-F-08, FR-G-13 | axe clean; keyboard path through tree and palette shown |
| 3 | **Document and editor** | Reading and editing a document: toolbar, outline, cover, tags, people editing at the same time, offline and overlap notices, read-only view with no edit controls, archived and trash states, comments beside the text, history and comparing two versions | FR-A-13, FR-B-07, FR-B-10, FR-C-01, FR-C-04, FR-C-06 to FR-C-10, FR-D-03 to FR-D-05, FR-E-01, FR-E-02, FR-E-05, FR-F-07, FR-F-09, CON-003 | axe clean; long Italian labels fit |
| 4 | **Search and sharing** | Search results with filters and the empty and no-access cases; the share dialog: permissions by group and member, inherited and narrowed, invitations to a personal collection, the public link, a request for access | FR-F-01, FR-F-03, FR-F-04, FR-A-07 to FR-A-09, FR-A-12, FR-A-14, FR-A-15, FR-A-19 | axe clean; every destructive action red, trigger and confirmation alike |
| 5 | **Administration and closure** | Members, groups and collections, with their empty and error states; `frontend.md` §6 and §7 updated; the plan closed | FR-G-11, FR-G-12, FR-B-01, FR-B-17, `frontend.md` §6, §7 | axe clean; the owner agrees the whole set |

## Evidence

| # | Pages | Checks | Owner's word |
|---|---|---|---|
| 1 | `direction.html`, `tokens.css`; published as a private page | axe-core 4.13: 0 violations, light and dark, 1280 px and 360 px, English and Italian; all 16 token pairs per direction meet 4.5:1 (text) or 3:1 (controls, focus); no horizontal scroll. Corrections to the legacy brief: a `control` border token (its `line` is 1.2:1 on white, too faint for a field's edge), `ink-muted` darkened slightly, `on-danger` added for text on red | Chooses A (2026-10-06); asks that long titles in the tree stay on one line and scroll while pointed at, or wrap by choice (FR-F-11, shown in the sample tree), and whether colours can be configured (OQ-033): (a), the administrator's accent (FR-G-16), and light or dark per member (FR-F-12); system fonts with a Linux fallback; accepts decision-17 |
| 2 | `shell.html` (and `components.css`, taken out of `direction.html`); published as a private page | axe-core 4.13: 0 violations in 120 runs (15 screens, states and open layers, each light and dark, 1280 and 360 px, English and Italian); no horizontal scroll; a keyboard path checked in a browser: tree (arrows, expand, collapse, Shift+F10 menu, Enter opens), Ctrl+K palette opens a document and an action, a new personal collection refused without a name and then created. Fixed on review: a pinned document was told apart by colour only; its icon is now filled | Titles limited to 100 characters (FR-B-18; the S1 contract's 200 lowered in S2, task-58). Likes the look "fairly, not completely", in general: two alternative layouts added on the same tokens, B (sheet of paper) and C (quiet column), checked like the rest (168 runs, 0 violations); then asks for "something closer to the original project": look D added from the legacy application as built (`legacy:client/index.css`: white and neutral greys, terracotta accent, Instrument Serif and Sans, ink-filled primary actions; `legacy:client/components/AppShell.tsx`: search, navigation and starred documents in the sidebar), which differs from the legacy brief decision-17 rests on; 216 runs, 0 violations. Having seen the four, the owner keeps A on 2026-10-07: decision-17 stands; looks B to D removed, the page back to its first version (120 runs, 0 violations; keyboard path passes) |
| 3 | `shell.html` split into `shell.css` and the document added in `document.css`, scripts inline (as `.js` files oxlint linted them as product code, lesson L-011): one clickable prototype rather than one page per screen; two presence tokens added to `tokens.css`; published as a private page | axe-core 4.13: 0 violations in 248 runs (31 screens, states and open layers, light and dark, 1280 and 360 px, English and Italian); no horizontal scroll; a keyboard path checked in a browser: the "/" block menu owned by the editor (aria-activedescendant), the selection toolbar with Alt+F10, find with Ctrl+F, a comment anchor opening its thread, an @ mention, a reaction, a restore confirmed as a new version; a reader gets no editing control and no restore; without access, no title anywhere. Fixed on review: three class names shared by accident with the shell, a missing charset in the local pages, the callout text offset | Finds the colours too flat and the dark too black. Three palettes proposed on the same type and shape, after Notion, Linear's LCH redesign and Material's dark theme (`palettes.css`): 1 layered (a dark grey, elevation by lighter surfaces), 2 tinted (every neutral generated in OKLCH from the accent hue, as FR-G-16 needs), 3 colour in the content (a hue per collection, coloured tags and callouts). 408 runs, 0 violations; a green accent at the same OKLCH lightness failed AA (4.32:1), so the generated accent was darkened and five hues are checked. Having tried them, the owner keeps A as agreed (2026-10-07): the proposals are removed, the tokens unchanged. Asks for a greeting as the home's title that changes with time: FR-E-14 (name, part of the day, a variant per day, Monday morning and Friday afternoon of their own), shown with a time switch in the mockup bar; agrees step 3 (2026-10-07) |
| 4 | Search, the share dialog, invitations to a personal collection, "your public links", the public page and a revoked link, added to the prototype (`sharing.css` and an inline script); the palette offers "search every document"; the legacy share dialog and search page read first (lesson L-010) | axe-core 4.13: 0 violations in 376 runs (47 screens, states and open layers, light and dark, 1280 and 360 px, English and Italian); a keyboard path checked in a browser: search from the palette, accent-insensitive matching, filters alone listing documents; own permissions, an editor added from the combobox and one the collection does not let edit refused; a revoke confirmed first; an invitation sent, received, accepted and the collection left; a link revoked from the list; the public page with no shell and nothing editable. Fixed on review: the palette's click handler caught every listbox option, the presence highlight on the public page, the scroll carried from one screen to the next || Asks how shared collections are managed: three roles per shared collection, reader, writer and collection administrator (FR-A-07, FR-A-08, FR-A-12, FR-A-17, FR-A-18 changed; AC-A-07-2, AC-A-07-3, AC-A-18-2), shown in "Members and roles" with the last administrator kept; asks whether git repositories can sit inside a collection: they already can (FR-G-01, a document's subtree bound to a repository), shown in "Projects" with two repositories. 416 runs, 0 violations. Then: binding to git by members other than administrators later (OQ-034); the git badge in the collection's list too; an optional markdown description for collections (FR-B-19, AC-B-19-1), written by collection administrators. 432 runs, 0 violations. Then: the git mark opens its details, more for an administrator, with "check for updates now" (FR-G-17); a card for any member or agent selected (FR-E-15); an icon in one of eight colours for documents and collections (FR-B-20). 480 runs, 0 violations; overlapping faces were below the 24 px target and now sit apart. Then: anyone who reads a bound part checks git now, once a minute per binding (FR-G-03); past three faces a "+N" lists everyone present; icons searched by name, emoji when an administrator turns them on (FR-B-20). 528 runs, 0 violations. Emoji: after comparing Slack, Discord and Mastodon and the open sets, one open set for everyone (FR-B-20; the library is decided in its slice). Agrees step 4 (2026-10-07) |
| 5 | Administration added to the prototype (`admin.css` and an inline script), after the legacy admin page (collections with their storage, trusted SSH hosts): collections and their admins, a new database or git collection, bindings with their state, trusted SSH hosts with scan and approval, members and groups as the provider reported them, the accent colour with its contrast checked as FR-G-16 asks, the emoji switch; a member who opens it is told it is for administrators | axe-core 4.13: 0 violations in 600 runs (75 screens, states and open layers, light and dark, 1280 and 360 px, English and Italian); a keyboard path checked in a browser: tabs with arrow keys, a git collection refused without name and address then created, a host scanned and approved, members searched, a light accent refused with its ratio and a dark one saved and applied to the whole page. Fixed on review: the text on a dark accent was chosen between two light colours; a refused colour's preview was itself unreadable, so it shows once the colour passes. Found: deleting a collection is not defined (OQ-035) || Asks for a clearer binding error and for adding collections from the tree: a failing binding now has a pill, a summary above the table and a detail row saying what happened, what is waiting and what to do (update the credential, try again), and a flag on its git mark for administrators; administrators get a "+" beside the shared collections, and a collection made there opens at once. 624 runs, 0 violations. Then: a binding's settings are editable, and removing a subtree's binding keeps its documents (FR-G-01); the error is red text, no pill; a new collection takes its roles by search, with at least one collection admin; personal collections may be git, bound by their owner; git credentials are each member's own, shared only with the groups and members they choose, none by default, and managed on "your git credentials" (FR-G-18, FR-G-01, FR-G-04, FR-B-16 changed; OQ-034 resolved in part). 696 runs, 0 violations |
