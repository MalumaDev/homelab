---
id: decision-18
title: 'Component catalogue: Storybook 10, stories as the component tests, dev-only'
date: '2026-10-07 15:20'
status: accepted
---
## Context

`docs/engineering/frontend.md` §7 point 1 left open whether views get a component catalogue (one page per
state) or component tests only; the owner asked on 2026-10-06 whether Storybook makes sense, and the S2a
plan (`docs/plans/s2a-permissions-tree.md`, step 1, task-60.1) decides it before the first real screens.

What it must serve:

- **Review by the owner.** In the design iteration every round of review went through a published page of
  every state (`docs/design/shell.html`). From S2a the views are real React components; without a catalogue
  the owner reviews them only by running the application and reaching each state by hand.
- **Tests of every state** (`frontend.md` §2: empty, loading, error, read-only, editable), already written
  with Vitest browser mode, `vitest-browser-react` and axe (decision-12, `packages/client/src/test/render.tsx`).
- **No second description of the same states** that can drift from the tests.

### Findings at primary sources (2026-10-07)

| Option | Version, licence | Last releases | Fits our stack |
|---|---|---|---|
| **Storybook** (`storybook`, `@storybook/react-vite`, `@storybook/addon-vitest`, `@storybook/addon-a11y`) | 10.6.1, MIT | 2026-08-20, 09-02, 09-29 | Peers: Vite 5 to 8, React 16.8 to 19, Vitest 3 to 5, `@vitest/browser-playwright` 4 or 5 (npm registry) |
| **React Cosmos** (`react-cosmos`) | 7.4.1, MIT | 2026-04-17, 08-17, 08-31 | React 18 or later; no Vitest integration |
| **Ladle** (`@ladle/react`) | 5.1.1, MIT | last on 2025-11-04 | React 18 or later; no release for eleven months |
| **Component tests only** | — | — | What S1 does today |

- **Stories become tests.** "The Vitest addon works by using a Vitest plugin to transform your stories into
  Vitest tests using portable stories", run in a real browser with Playwright's Chromium; with an existing
  Vitest setup a separate test project is recommended, and the accessibility addon runs its checks in the same
  tests ([Storybook, Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)).
  Stories can also be reused in plain Vitest tests without running Storybook, through `composeStories`
  ([Storybook, portable stories](https://storybook.js.org/docs/api/portable-stories/portable-stories-vitest)).
- **Weight.** A clean resolution of Storybook's four packages over our React, Vite and Vitest versions adds
  227 entries to npm's count (309 against 82), about 25 of them esbuild's platform binaries of which one is
  installed, and part of them (Babel) already in our lockfile through Lingui. Two have install scripts:
  `esbuild` and `fsevents` (macOS only). `storybook` itself depends on `@vitest/expect` and `@vitest/spy`
  3.2.4, so a second copy of those sits beside Vitest 5 (npm registry, `npm install --package-lock-only`,
  2026-10-07).
- **Release pace.** Three releases in six weeks: upgrades are frequent, each one its own change under the
  7-day minimum release age (decision-9).

## Decision

Accepted by the owner on 2026-10-07.

1. **Storybook 10** (`storybook`, `@storybook/react-vite`, `@storybook/addon-vitest`,
   `@storybook/addon-a11y`), exact versions, in `packages/client` as development dependencies only; the
   dev-only check (`tools/checks/dev-only.ts`) keeps it out of the production build and the image.
2. **A story per state of a view is the view's component test.** The stories run as a separate Vitest
   project in browser mode, with axe through the accessibility addon; a story that fails axe fails
   `make check`. Tests that need more than a state (keyboard paths, a sequence of actions) stay plain Vitest
   tests, reusing the stories through `composeStories`. The `show()` helper of S1 is retired as views move
   to stories.
3. **The catalogue is the review surface.** At the end of each step that adds or changes a view, the static
   build of the catalogue is published as a private page for the owner, as the prototype was.
4. **Install scripts:** `esbuild` is listed in `allowBuilds` as not allowed to run its script (it works from
   its platform package); this is checked when it is installed, and if it does not hold, the step stops and
   asks the owner (decision-9 point 4).

Rejected: React Cosmos (no test integration, so states would be described twice); Ladle (no release for
eleven months); component tests only (no review surface for the owner without running the application).

## Consequences

- The owner reviews every state of every view from a link, as in the design iteration, from S2a step 2 on.
- `frontend.md` §7 point 1 is settled; §8 names Storybook; `testing.md` says that views are tested through
  their stories.
- About two hundred more development packages to audit and keep current, with frequent releases; none
  reaches production.
- A second copy of Vitest's `expect` and `spy` (3.2.4) is installed for Storybook's own use; our tests keep
  Vitest 5's.
- Leaving Storybook later means turning the stories into plain Vitest tests: each story is a component with
  its props, so the change is mechanical, but it touches every view's tests.
