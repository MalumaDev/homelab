---
id: decision-17
title: 'Visual direction A: paper and cobalt, system fonts, Lucide icons'
date: '2026-10-06 15:05'
status: accepted
---
## Context

`docs/engineering/frontend.md` §6 requires a visual direction agreed with the owner before the first
real screens, and §7 point 1 left open whether the legacy design brief (`legacy:mockup/DESIGN.md`) is
reused. Step 1 of the design iteration (`docs/plans/d-design-iteration.md`, task-55.1) showed two
directions side by side in `docs/design/direction.html`, every control in every state, light and dark,
English and Italian:

- **A, paper and cobalt**: the legacy brief [LF]: warm paper neutrals, ink text, one cobalt accent, a
  serif for titles over a system sans, radius 8 and 12 px.
- **B, slate and teal**: cool neutrals, a deep teal accent, sans only, radius 4 and 6 px, denser.

The owner chose **A** on 2026-10-06, accepted system fonts, and asked for three things that became
requirements first (AGENTS.md §11.2): long titles in the tree stay on one line and scroll while pointed
at, or wrap by choice (FR-F-11); colours configurable, resolved as OQ-033 into an accent colour set by an
administrator and refused when it fails AA contrast (FR-G-16), and each member's choice of light, dark or
the device's setting (FR-F-12).

### What was measured (2026-10-06)

- axe-core 4.13 on `direction.html`: 0 violations, light and dark, 1280 and 360 px, English and Italian.
- The 16 token pairs of each direction, measured with the WCAG 2.2 formula on the surface each is used
  on: all meet 4.5:1 for text and 3:1 for control borders and the focus ring.
- The legacy brief needed three corrections: its `line` colour is 1.2:1 on white, too faint as the only
  edge of a field (WCAG 1.4.11), so a `control` border token was added (3.7:1 light, 3.7:1 dark);
  `on-danger` was added for text on red; `ink-muted` was darkened slightly (5.4:1 on the page).
- Where the brief no longer fits the accepted decisions: it names shadcn components on Radix, while
  decision-6 chose React Aria Components with Tailwind CSS; its reflow width of 320 px stays (WCAG 1.4.10),
  below NFR-050's 360 px.

### Icon sets compared at primary sources (npm registry, 2026-10-06)

| Package | Version, licence | Last releases | Dependencies | Notes |
|---|---|---|---|---|
| `lucide-react` | 1.52.0, ISC | 2026-10-02, 10-03, 10-04 | none; `sideEffects: false` | the legacy brief's set; React 16.5 to 19 as peer; icons `aria-hidden="true"` by default, label on the button ([Lucide, accessibility](https://lucide.dev/guide/react/advanced/accessibility)); only imported icons are bundled ([Lucide for React](https://lucide.dev/guide/packages/lucide-react)) |
| `@tabler/icons-react` | 3.49.0, MIT | 2026-09-18, 09-22, 10-05 | `@tabler/icons` | more icons, similar stroke style; one more package |
| `@phosphor-icons/react` | 2.1.10, MIT | last on 2025-05-22 | none | six weights; no release for 16 months |
| `@heroicons/react` | 2.2.0, MIT | last on 2024-11-18 | none | a few hundred icons, too few for an editor toolbar |

Lucide releases almost daily; the 7-day minimum release age (decision-9) and exact pins absorb that.

## Decision

Accepted by the owner on 2026-10-06.

1. **Direction A** is the visual direction. Its tokens are `docs/design/tokens.css` (direction A), with
   the three corrections above; the client's styles in S2 read the same values, so a token changes in one
   place.
2. **The legacy brief's rules are adopted** as written, except where the Context says it no longer fits:
   one primary action per view; secondary actions outlined, never filled; every destructive action red,
   trigger and confirmation alike; every control ships default, hover, focus, active, disabled, loading,
   error and selected states; a 2 px accent focus ring on every interactive element; two shadow levels;
   titles at least 2.5 times the body size; document text 16 px at about 72 characters; sidebar as a
   drawer under 900 px; no horizontal scroll at 320 px; no emoji in the interface. Copy is written in
   English and Italian, and every text must fit in both (FR-G-13).
3. **System font stacks**, no font files: a serif stack for titles (Iowan Old Style, Palatino Linotype,
   Book Antiqua, Palatino, Georgia, then Liberation Serif and DejaVu Serif, which Linux
   systems usually have and the others often lack, as Wikipedia adds Times for the same reason
   ([MediaWiki, Typography Update](https://www.mediawiki.org/wiki/Typography_Update))), the system sans for the interface and body, the system monospace for
   code. Nothing to bundle, licence or cache offline.
4. **Icons from `lucide-react`**, exact version, added in S2 with its first use; each icon imported by
   name; an icon-only button carries its label on the button.
5. **The accent colour is a setting** (FR-G-16): the administrator sets `accent` for light and for dark;
   `accent-strong`, `selection` and `on-accent` (white or ink, whichever contrasts more) are derived from
   it; the colour is refused when a pair of the token table that uses it fails AA. Every other token is
   fixed.
6. **The member chooses light, dark or the device's setting** (FR-F-12), and one-line or wrapped titles in
   the tree (FR-F-11), remembered like the layout (FR-F-10).

## Consequences

- Steps 2 to 5 of the design iteration draw every screen in direction A; on acceptance, direction B is
  removed from `tokens.css` and `direction.html` keeps only A.
- `frontend.md` §7 point 1 is settled; §8 names Lucide and the tokens.
- Titles look slightly different from one system to another (Palatino on Windows, Iowan Old Style on
  Apple devices, Liberation or DejaVu Serif on Linux), as on Wikipedia and GitHub, which use system
  fonts too. A bundled serif would make them identical at the cost of a font file
  to ship and cache; it can replace the stack later without changing anything else.
- A configured accent can only be one that passes the contrast check, so accessibility does not depend
  on the administrator's taste; the check runs when the colour is saved and in the client's tests.
- One more runtime dependency in the client (`lucide-react`), with no dependencies of its own.
