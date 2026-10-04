---
id: decision-12
title: >-
  Tests: Vitest 5 with browser mode, Playwright, axe-core; oidc-provider as test
  identity provider
date: '2026-10-04 07:43'
status: proposed
---
## Context

G4 small decision 12 (`.agent/decisions-pending.md`), needed by S1. What the tests must cover:

- every acceptance criterion as a test carrying its ID (AGENTS.md §12.1, 146+ criteria), the TDD step
  of `docs/engineering/workflow.md` §2;
- the server's modules and routes (Fastify `inject()`, decision-10) on a **real** SQLite database and
  **real** git repositories in temporary directories, never mocks (KP-003; decision-3, decision-11);
- the client's components in each state (`frontend.md` §2), with accessibility checks to WCAG 2.2 AA
  (NFR-020): focus, keyboard and layout need a real browser;
- end-to-end scenarios across browsers (NFR-050), including several members and agents editing one
  document at once (FR-C-03, NFR-003);
- sign-in through OIDC without a built-in account in production (CON-006); and AC-A-02-1, which asks
  for **two different** standards-compliant providers.

### Findings at primary sources (2026-10-04)

1. **Vitest** is at **5.0.3** (npm, 2026-09-30). Its browser mode, stable since version 4, runs tests in
   real Chromium, Firefox or WebKit through a Playwright provider (`@vitest/browser-playwright`, 5.0.3),
   with accurate focus, tab order, layout and real input events, which jsdom does not have;
   `vitest-browser-react` (2.3.0) mounts React components there.
2. **Playwright** (`@playwright/test` 1.63.0, Apache-2.0, published 2026-10-04) drives Chromium,
   Firefox and WebKit, with several isolated browser contexts per test.
3. **axe-core** (4.13.0, MPL-2.0) and **`@axe-core/playwright`** (4.13.0) run WCAG checks in a page.
4. **oidc-provider** (9.12.2, MIT, 2026-09-05) is an OpenID Certified authorisation server for Node,
   mountable in a Node application: it can run inside tests and as a local provider for development
   with synthetic users.
5. The legacy project had a built-in development provider of its own (LD-002) and few tests (KP-003).

### Options

| Need | Chosen | Alternatives |
|---|---|---|
| Unit and integration (server, shared modules) | Vitest 5 | Node's test runner: fewer features, no browser mode; Jest: slower ESM story |
| Component tests | Vitest browser mode, Playwright provider, real Chromium | jsdom: no real focus, layout or events, a poor fit for an editor and WCAG checks |
| End to end | Playwright | Cypress: one browser engine family per run, weaker multi-context support |
| Accessibility | axe-core in component and end-to-end tests, plus the manual walkthrough (NFR-020) | Lighthouse: page audits only |
| Test identity provider | oidc-provider (certified, in-process) | A provider in a container for every run: heavier; a hand-written fake: not a real OIDC provider |

## Decision

Proposed:

1. **Vitest 5** for unit and integration tests of the server and shared modules, routes called through
   Fastify's `inject()`, on real SQLite files and real git repositories in temporary directories.
2. **Vitest browser mode** with the **Playwright provider** and `vitest-browser-react` for component
   tests, in real Chromium; every state of a view has a test and an **axe-core** check.
3. **Playwright** for end-to-end tests against the built application: Chromium, Firefox and WebKit, a
   desktop size and a 360-pixel-wide one (NFR-050); real-time scenarios use several browser contexts
   and an MCP client (FR-C-03, FR-G-07); **`@axe-core/playwright`** on every screen (NFR-020).
4. **oidc-provider** is the identity provider of tests and of local development, with synthetic users
   and groups (AGENTS.md §9). It never ships in the production image or the Proxmox installation, and
   production refuses to start without a configured external provider (CON-006, decision-8).
5. AC-A-02-1 (two providers) runs in a slower suite against **a second, independent
   standards-compliant provider started as a container**, chosen at implementation; this suite runs
   before each release.
6. A test carries the acceptance criterion it verifies in its name (for example
   `AC-A-01-1 sends the member to the provider with PKCE`), so that `tools/doclint.py` and a reviewer
   can find it (AGENTS.md §12.1).

## Consequences

- S1 adds these tools as development dependencies, pinned (decision-9); `make verify-fast` runs unit,
  integration and component tests, `make verify` adds end-to-end, accessibility and the release suite
  of point 5 when asked.
- Browsers for Playwright are downloaded by its installer: a development and CI-machine step,
  documented in `docs/engineering/testing.md`.
- axe-core is MPL-2.0: used as a development tool only, not shipped, so its terms do not reach the
  product.
- Load tests for NFR-001 to NFR-004 are a small decision of S10.
- Not chosen: jsdom for components, Cypress, Jest, a hand-written fake identity provider.

Sources (2026-10-04, primary): npm registry (`npm view` of vitest, @vitest/browser-playwright,
vitest-browser-react, @playwright/test, @axe-core/playwright, axe-core, oidc-provider,
@testing-library/react); Vitest browser mode (sitepoint.com/vitest-4-browser-mode-component-testing-without-playwright/,
mayashavin.com/articles/component-testing-browser-vitest); oidc-provider (github.com/panva/node-oidc-provider).
