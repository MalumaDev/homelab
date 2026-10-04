---
id: decision-13
title: 'Code checks: TypeScript 7, oxlint with type-aware rules and boundaries, Prettier'
date: '2026-10-04 08:38'
status: accepted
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

Checked in depth at the owner's request (2026-10-04):

8. **Anything that loads TypeScript as a library breaks on TypeScript 7.0** until 7.1's API. Confirmed
   cases: typescript-eslint (finding 2) and **dependency-cruiser**, which needs TypeScript's JavaScript
   API: **with TypeScript 7 installed it analyses 0 modules and still exits 0**, a silent pass; it
   supports TypeScript only below 6.0, and its `swc` parser, the alternative, is deprecated. Not
   affected: Vite and Vitest (their own transforms), Playwright, Kysely's code generator (reads the
   database), the `tsc` command itself.
9. **oxlint covers boundaries natively**: its `no-restricted-imports` takes gitignore-style or regex
   patterns with custom messages, and its configuration applies rules per directory through
   `overrides` with file globs. That expresses components.md's rules without a TypeScript API.
10. **The two missing type-aware rules** are `naming-convention` and `prefer-destructuring`: style
    rules, not the safety rules this decision needs. tsgolint accepts no rules beyond typescript-eslint's.
11. **Lingui's rule** `no-unlocalized-strings` works in oxlint's JS plugins except its `useTsTypes`
    option, which needs typescript-eslint's parser. An ESLint fallback would need that parser too, and
    therefore TypeScript 6: it is not a real fallback while we are on 7.
12. **Editors**: TypeScript 7's language service runs natively in VS Code (time to first error in the VS
    Code codebase from about 17.5 s to under 1.3 s).

### Options

| Option | For | Against |
|---|---|---|
| **A. TypeScript 7 + oxlint with type-aware rules** | Current TypeScript; near-complete type-aware coverage on 7 itself; fast; no wait | Type-aware coverage "very close", not total; the Lingui rule runs through the JS plugin API, still alpha |
| B. TypeScript 6.0 + ESLint 10 + typescript-eslint (strict, type-checked) | The most proven setup; every plugin works | Stays on a release that only gets critical fixes; moving to 7 waits for 7.1 (November 2026) and typescript-eslint's support, date unknown; slower |
| C. Biome 2 for lint and format | One tool, fast | Type-aware rules at about 75% and file-local; plugin ecosystem smaller |

## Decision

Accepted by the owner on 2026-10-04: **option A.**

1. **TypeScript 7** for type checking (`tsc --noEmit` in `make check`), strict mode plus
   `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`,
   `noFallthroughCasesInSwitch`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`,
   `verbatimModuleSyntax`; no options unsupported by TypeScript 7 (finding 3).
2. **oxlint** with **type-aware linting** on (tsgolint), its TypeScript, React, React hooks, import and
   jsx-a11y rules, and every type-aware rule it implements set to error; zero warnings allowed.
3. **eslint-plugin-lingui** through oxlint's JS plugins, `no-unlocalized-strings` without its
   `useTsTypes` option (finding 11). If the alpha API fails it, the fallback is a small repository check
   for literal text in JSX outside the translation layer, proven on a violation fixture; not ESLint,
   which would need TypeScript 6.
4. **Prettier** formats code and checks it in `make check`; markdown is left to its authors.
5. **Module boundaries** (components.md, `frontend.md` §2) are oxlint `no-restricted-imports` rules
   applied per directory with `overrides` (finding 9), not dependency-cruiser (finding 8). A deliberate
   violation is kept as a fixture for each rule to prove it fails (`docs/engineering/workflow.md` §2).
6a. **No silent passes**: every check in `make check` that scans files reports how many it scanned and
   fails when that number is zero (finding 8).
6. **No `sql.raw` outside migrations**: a small repository check in `make check`, proven on a
   violation fixture.
7. Versions pinned (decision-9). When typescript-eslint supports TypeScript 7, comparing it with
   oxlint is a new decision, not an automatic switch.

## Consequences

- S1 adds `typescript`, `oxlint`, `oxlint-tsgolint`, `prettier` and `eslint-plugin-lingui` as
  development dependencies.
- The two missing type-aware rules (`naming-convention`, `prefer-destructuring`) are style rules; naming
  is left to review.
- Any new development tool is checked for TypeScript 7 before it is adopted: a tool that loads
  TypeScript as a library waits for 7.1 (finding 8).
- If the type-aware linter misbehaves in practice (wrong results, memory), option B is the fallback:
  pin TypeScript 6.0 and use typescript-eslint until it supports TypeScript 7.
- Not chosen now: B (an older compiler, an unknown wait), C (weaker type-aware rules),
  dependency-cruiser (silent on TypeScript 7).

Sources (2026-10-04, primary): npm registry (`npm view` of typescript, typescript-eslint,
@typescript-eslint/parser peer dependencies, oxlint, oxlint-tsgolint, @biomejs/biome, prettier, oxfmt,
dependency-cruiser, eslint-plugin-boundaries, eslint-plugin-lingui, eslint-plugin-react-hooks);
TypeScript 6.0 maintenance (github.com/microsoft/TypeScript/issues/62963); TypeScript 7 release
(infoq.com/news/2026/08/typescript-7-released/); oxlint type-aware linting
(oxc.rs/docs/guide/usage/linter/type-aware.html), tsgolint (github.com/oxc-project/tsgolint,
infoq.com/news/2026/09/tsgolint-oxlint-typescript/), JS plugins (oxc.rs/docs/guide/usage/linter/js-plugins.html);
oxfmt (oxc.rs/docs/guide/usage/formatter.html); tsgolint rule list (raw.githubusercontent.com/oxc-project/tsgolint/main/README.md);
dependency-cruiser and TypeScript 7 (github.com/sverweij/dependency-cruiser/releases,
github.com/sverweij/dependency-cruiser/blob/main/doc/options-reference.md, github.com/donfear/inup/pull/142);
oxlint `no-restricted-imports` (oxc.rs/docs/guide/usage/linter/rules/eslint/no-restricted-imports.html) and
configuration overrides (oxc.rs/docs/guide/usage/linter/config.html); Lingui plugin (github.com/lingui/eslint-plugin);
TypeScript 7 in VS Code (visualstudiomagazine.com/articles/2026/07/08/typescript-7-arrives-to-rock-vs-code-with-go-powered-speed.aspx); Biome type inference
(biomejs.dev/blog/biome-v2/, dev.to/herrington_darkholme/trying-out-biome-v2s-type-inference-and-knowing-its-limits-1j36).
