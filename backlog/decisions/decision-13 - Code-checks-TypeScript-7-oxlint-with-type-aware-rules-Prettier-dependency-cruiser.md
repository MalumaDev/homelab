---
id: decision-13
title: >-
  Code checks: TypeScript 7, oxlint with type-aware rules, Prettier,
  dependency-cruiser
date: '2026-10-04 08:38'
status: proposed
---
## Context

G4 small decision 13 (`.agent/decisions-pending.md`), needed by S1. `make check` must run, besides the
tests (decision-12): type checking, lint with **type-aware** rules (unhandled promises, unsafe `any`,
always-true conditions), formatting, and three project rules:

- **module boundaries** (`docs/architecture/components.md`): only the storage layer reaches the
  database, adapters hold no rules, the client's `api` module is the only way to the server, test
  fixtures never reach the product;
- **no literal interface text** outside the translation layer (FR-G-13, NFR-021, `frontend.md` §1);
- **no `sql.raw` outside migrations** (decision-11);
- React hooks rules, accessibility lint where it helps (NFR-020).

### Findings at primary sources (2026-10-04)

1. **TypeScript 7.0** (the compiler ported to Go) was released on 2026-07-08; npm's `latest` is 7.0.2.
   Builds are about 8 to 12 times faster. It ships **without a stable programmatic API**; the 7.1
   plan stabilises one (beta 2026-10-06, stable 2026-11-24). **TypeScript 6.0** is the last
   JavaScript-based release; no 6.1 is planned; 6.0 gets only security and critical fixes.
2. **typescript-eslint** 8.71 requires `typescript >=4.8.4 <6.1.0`: it does **not** support TypeScript
   7, and has said it needs 7.1's stable API first. Projects are pinning TypeScript 6 until it does.
3. **oxlint** (1.86) with **tsgolint** (stable v7, September 2026) runs type-aware rules on TypeScript
   7 itself: 60 of 62 targeted typescript-eslint rules, among them `no-floating-promises`,
   `no-misused-promises`, `strict-boolean-expressions`, `switch-exhaustiveness-check`,
   `no-unnecessary-condition`, `restrict-template-expressions`; reported 12 to 18 times faster than
   ESLint with typescript-eslint. Its documentation still says coverage is "incomplete (but very
   close)", warns of high memory on very large codebases, and requires TypeScript 7 (some legacy
   `tsconfig` options, such as `baseUrl`, are unsupported).
4. oxlint runs **ESLint plugins** through its JS plugin API, which is **alpha**; React hooks and
   testing-library plugins are among those tested. Type-aware rules cannot come from JS plugins.
5. **Biome 2** (2.5) infers types itself; its `noFloatingPromises` catches about 75% of what
   typescript-eslint catches, within one file.
6. **Formatters**: Prettier 3.9 is the reference; oxfmt (0.71) passes 100% of Prettier's JavaScript and
   TypeScript conformance tests but is before 1.0.
7. **Boundaries**: dependency-cruiser (18.5) checks import rules from the module graph, independently of
   any linter; eslint-plugin-boundaries (7.2) does it inside ESLint. **Translations**:
   eslint-plugin-lingui (0.16) has a rule against unlocalised strings.

### Options

| Option | For | Against |
|---|---|---|
| **A. TypeScript 7 + oxlint with type-aware rules** | Current TypeScript; near-complete type-aware coverage on 7 itself; fast; no wait | Type-aware coverage "very close", not total; the Lingui rule runs through the JS plugin API, still alpha |
| B. TypeScript 6.0 + ESLint 10 + typescript-eslint (strict, type-checked) | The most proven setup; every plugin works | Stays on a release that only gets critical fixes; moving to 7 waits for 7.1 (November 2026) and typescript-eslint's support, date unknown; slower |
| C. Biome 2 for lint and format | One tool, fast | Type-aware rules at about 75% and file-local; plugin ecosystem smaller |

## Decision

Proposed: **option A.**

1. **TypeScript 7** for type checking (`tsc --noEmit` in `make check`), strict mode plus
   `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`,
   `noFallthroughCasesInSwitch`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`,
   `verbatimModuleSyntax`; no options unsupported by TypeScript 7 (finding 3).
2. **oxlint** with **type-aware linting** on (tsgolint), its TypeScript, React, React hooks, import and
   jsx-a11y rules, and every type-aware rule it implements set to error; zero warnings allowed.
3. **eslint-plugin-lingui** through oxlint's JS plugins for unlocalised strings. If it fails under
   the alpha API, the fallback is ESLint running that plugin alone (no type-aware rules needed for it).
4. **Prettier** formats code and checks it in `make check`; markdown is left to its authors.
5. **dependency-cruiser** enforces the module boundaries of components.md and `frontend.md` §2, as
   rules in the repository; a deliberate violation is kept as a fixture to prove each rule fails
   (`docs/engineering/workflow.md` §2).
6. **No `sql.raw` outside migrations**: a small repository check in `make check`, proven on a
   violation fixture.
7. Versions pinned (decision-9). When typescript-eslint supports TypeScript 7, comparing it with
   oxlint is a new decision, not an automatic switch.

## Consequences

- S1 adds `typescript`, `oxlint`, `oxlint-tsgolint`, `prettier`, `dependency-cruiser` and
  `eslint-plugin-lingui` as development dependencies.
- The rules the two missing type-aware rules would have caught rely on code review until tsgolint
  adds them; which two they are is checked when S1 configures the linter.
- If the type-aware linter misbehaves in practice (wrong results, memory), option B is the fallback:
  pin TypeScript 6.0 and use typescript-eslint until it supports TypeScript 7.
- Not chosen now: B (an older compiler, an unknown wait), C (weaker type-aware rules).

Sources (2026-10-04, primary): npm registry (`npm view` of typescript, typescript-eslint,
@typescript-eslint/parser peer dependencies, oxlint, oxlint-tsgolint, @biomejs/biome, prettier, oxfmt,
dependency-cruiser, eslint-plugin-boundaries, eslint-plugin-lingui, eslint-plugin-react-hooks);
TypeScript 6.0 maintenance (github.com/microsoft/TypeScript/issues/62963); TypeScript 7 release
(infoq.com/news/2026/08/typescript-7-released/); oxlint type-aware linting
(oxc.rs/docs/guide/usage/linter/type-aware.html), tsgolint (github.com/oxc-project/tsgolint,
infoq.com/news/2026/09/tsgolint-oxlint-typescript/), JS plugins (oxc.rs/docs/guide/usage/linter/js-plugins.html);
oxfmt (oxc.rs/docs/guide/usage/formatter.html); Biome type inference
(biomejs.dev/blog/biome-v2/, dev.to/herrington_darkholme/trying-out-biome-v2s-type-inference-and-knowing-its-limits-1j36).
