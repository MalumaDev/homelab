# S1: walking skeleton

Status: Done, 2026-10-06; not released (no release yet, S10). Open, as tasks of their own: task-52 (Lingui's native macro transform), task-53 (Caddy's latest
release), task-54 (the `braces` audit exception); the criteria S1 starts and later slices close are listed
below. The release-age exception (task-51) was removed on 2026-10-07. Task: task-48.

The first slice with code ([implementation-plan.md](implementation-plan.md), S1). It proves the whole
chain before features: proxy, sign-in, server, database, client, checks.

**Exit:** a member signs in through the team's provider, creates a personal collection, creates and reads
an empty document in it, in Italian or English; an administrator does the same in a shared database
collection; the container runs behind a proxy; `make check` covers code. Sharing waits for permissions
and invitations in S2 (OQ-032).

How each step is done: [`workflow.md`](../engineering/workflow.md) §2 (RED, GREEN, REFACTOR, evidence);
how code is written: [`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md);
how tests are written: [`testing.md`](../engineering/testing.md). Tools: decision-9 to decision-15.

## Criteria

Closed in S1:

- Access: AC-A-01-1, AC-A-01-2, AC-A-03-1, AC-A-03-2, AC-A-04-1, AC-A-04-2, AC-A-05-1, AC-A-06-1,
  AC-A-06-2.
- Content: AC-B-01-2, AC-B-04-2, AC-B-16-1.
- Audit: AC-D-08-1 (on the writer, with a synthetic agent actor), AC-D-10-1.
- Languages: AC-G-13-1, AC-NFR-021-1.
- Platform: AC-NFR-010-1, AC-NFR-011-1, AC-NFR-012-1 (sign-in), AC-NFR-041-1, AC-NFR-042-1.

Started in S1, closed later (the part S1 cannot reach):

| Criterion | S1 covers | Closed in |
|---|---|---|
| AC-A-06-3 | Listing collections and opening a document by its address | S6 (search), S2 (export) |
| AC-B-01-1 | Database storage; a non-administrator is refused | S2 (default permissions), S3 (git storage) |
| AC-B-04-1 | Creating at the top level is refused to a non-administrator | S2 (read-only folders) |
| AC-D-09-1 | FR-D-09 on collection and document creation | S2 (permission changes) |
| AC-NFR-016-1 | HTTP routes | S8 (MCP tools) |
| AC-NFR-044-1 | The version check and the reload prompt | S3 (the edit kept in Yjs) |
| AC-NFR-040-1 | Two identity providers and two sets of limits | S3 (storage) |
| AC-NFR-014-1, AC-NFR-015-1, AC-NFR-020-1 | Every endpoint and screen of S1 | Every slice; full run in S10 |

Not in S1: AC-A-02-1 (the release suite with a second provider), AC-NFR-040-2 and AC-NFR-043-* (S10), the backup before migrations (with backups, S10).

## Resolved question

**OQ-032** (owner, 2026-10-05): every member creates personal collections (FR-B-16); administrators do
not see them (FR-A-06) except through emergency access (FR-A-20, S9); invitations come with
permissions in S2 (FR-A-19).

## Steps

Each step is one subtask of task-48 (task-48.1 to task-48.13, in step order) and one branch (`feature/s1-<n>-<slug>`). "Starts from" is the first
failing test; "Verification" is what closes the step besides `make verify`.

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Toolchain and workspace**: pnpm workspace with `server`, `client`, `contract`, `editor-schema`; Node 26 and pnpm 12 pins (decision-16); TypeScript 7, oxlint, Prettier, Vitest; `make verify-fast` and `make verify` run the code tiers | The Node version check fails on a fixture declaring another major; Vitest fails when it finds no test | decision-9, decision-16, decision-13 points 1, 2, 4, 6a | `make verify` runs type check, lint, format and tests, each reporting what it scanned |
| 2 | **Repository checks**: package boundaries, no `sql.raw` outside migrations, test-only code never imported by the product | Each check fails on its violation fixture | decision-13 points 5, 6 | Each fixture kept and failing; clean code passes |
| 3 | **Server skeleton**: `config` module (refuses to start on an incomplete OIDC setting), Fastify, request ID, Pino with redaction, the one error handler, the release version on every response, liveness and readiness | Readiness with the provider unreachable answers healthy | AC-NFR-041-1, AC-NFR-042-1; NFR-044 (server side) | Start refused with a message on a bad setting; the redaction list tested |
| 4 | **Contract enforcement**: `fastify-type-provider-zod`; the `onRoute` check; the OpenAPI build in `make check` | A route with no response schema registers and the server starts | AC-NFR-016-1 (routes) | Undeclared field stripped; wrong shape and undeclared status fail; OpenAPI builds |
| 5 | **Storage and migrations**: Kysely over `better-sqlite3`, connection settings, the Migrator at start, refusal of a newer database, `kysely-codegen` check; measure `node:sqlite` against `better-sqlite3` (decision-11 point 8) and response validation cost (decision-15) | The server starts on a database with an unknown migration | decision-11 points 1 to 4, 6, 8 | Measurement recorded in this plan; types check fails on a stale type file |
| 6 | **Audit writer**: append-only table with triggers, the writer sharing the change's transaction, refusal when it cannot write | An `UPDATE` on an audit entry succeeds | AC-D-08-1, AC-D-10-1; FR-D-09 | A change whose audit write fails leaves nothing behind |
| 7 | **Sign-in and identity**: `openid-client` with PKCE, state and nonce; callback; member directory; display-name fallback; groups and the administrator group; `oidc-provider` in tests and development | A request with no session is answered with the page, not sent to the provider | AC-A-01-1, AC-A-01-2, AC-A-03-1, AC-A-03-2, AC-NFR-010-1 | Session cookie attributes checked; HTTP sent to HTTPS behind a trusted proxy |
| 8 | **Session life**: expiry, return address, sign-out | A session past its time is still accepted | AC-A-04-1, AC-A-04-2, AC-A-05-1 | Clock injected, never waited for |
| 9 | **Forgery and rate limits**: the Fetch Metadata and `Origin` hook on every state-changing request; the sign-in limit | A cross-site `POST` with the member's cookie is carried out | AC-NFR-011-1, AC-NFR-012-1 (sign-in) | Same-site requests still pass |
| 10 | **Collections and documents API**: `access` (owners their personal collections, administrators the shared ones, nothing else until S2); create personal and shared database collections, list them; create a document at the top level with a title; read it; every change through the audit writer | A member who is not an administrator creates a shared collection | AC-A-06-1, AC-A-06-2, AC-B-01-2, AC-B-04-2, AC-B-16-1; AC-A-06-3, AC-B-01-1, AC-B-04-1, AC-D-09-1 (S1 part) | Authorisation tests for every endpoint and role that exists in S1 (NFR-015) |
| 11 | **Client shell**: Vite and React, TanStack Router and Query, the `api` module (error shape, request ID, version guard), Lingui in English and Italian with strict compile, the member's language stored on the server; the check for unlocalised text in JSX (decision-13 point 3), moved from step 2 | A text present only in English passes the checks; untranslated JSX text passes the lint | AC-G-13-1, AC-NFR-021-1; AC-NFR-044-1 (S1 part); decision-13 point 3 | Language kept at the next sign-in; stale-release prompt shown |
| 12 | **Screens**: home with collections, create a personal collection (with the privacy notice of FR-B-16) or, for administrators, a shared one, a collection's documents, create a document, read a document; plain styling until the design iteration (D) | The component test of the home's empty state finds no screen | Exit of S1; AC-NFR-020-1 (S1 screens) | Component tests with axe for every state; end-to-end from sign-in to reading on Chromium, Firefox and WebKit, desktop and 360 px |
| 13 | **Container**: the image (Node 26 slim, git and SSH client, non-root), the Compose file with the optional Caddy, the trusted-proxy setting | The end-to-end test against the image behind Caddy cannot reach the system | AC-NFR-040-1 (S1 part); decision-8 points 1 to 3 | The S1 end-to-end tests pass against the image; a forwarded header from an untrusted address is ignored |

New dependencies arrive in the step that first needs them, pinned (decision-9), each named in its
step's commit; none outside decision-9 to decision-15 without a new decision.

## Evidence

One entry per step, written in the step's commit: date, RED (one line), GREEN (the command).

| # | Date | RED | GREEN |
|---|---|---|---|
| 1 | 2026-10-05 | `vitest run` with no test: "No test files found, exiting with code 1"; then `node-version.test.ts`: "Cannot find module './node-version.ts'" | `make PYTHON=python verify` |
| 2 | 2026-10-05 | `repository-checks.test.ts` before the rules: 5 failed, e.g. "expected [] to include 'eslint(no-restricted-properties)'" | `make PYTHON=python verify` |
| 3 | 2026-10-05 | `app.test.ts` and `config.test.ts` before the code: "Cannot find module './app.ts'"; `main.test.ts`: "expected 'node:internal/modules/cjs/loader…' to match /HOMELAB_OIDC_ISSUER/" | `make PYTHON=python verify` |
| 4 | 2026-10-05 | `contract.test.ts` before the type provider: 7 failed, e.g. "Failed building the serialization schema for GET: /test/item … schema is invalid" | `make PYTHON=python verify` |
| 5 | 2026-10-05 | `database.test.ts` before the code: "Cannot find module './database.ts'"; then "Migrator is not a constructor" (Kysely 0.29 exports it from `kysely/migration`) | `make PYTHON=python verify` |
| 6 | 2026-10-05 | `audit.test.ts` with the table but no triggers: AC-D-10-1 "promise resolved '{ insertId: 1n, …(2) }' instead of rejecting" (the update went through) | `make PYTHON=python verify` |
| 7 | 2026-10-05 | `sign-in.test.ts` before the code: AC-A-01-1 "expected 404 to be 302" (a page asked with no session was not sent to sign-in) | `make PYTHON=python verify` |
| 8 | 2026-10-06 | `session-life.test.ts` before the code: AC-A-04-1 "expected 200 to be 401" (a session past its time was still accepted) | `make PYTHON=python verify` |
| 9 | 2026-10-06 | `forgery.test.ts` before the hook: AC-NFR-011-1 "expected 200 to be 403" (a cross-site POST with the member's cookie was carried out) | `make PYTHON=python verify` |
| 10 | 2026-10-06 | `content.test.ts` before the routes: 12 failed, e.g. AC-A-06-2 "expected 404 to be 403" | `make PYTHON=python verify` |
| 11 | 2026-10-06 | `make verify` passed with seven interface texts missing in Italian; with `lingui check missing --verbose` it failed naming each. Also `language.test.ts` ("expected { …(4) } to match object { language: 'en' }"), `api.test.ts` ("Cannot find module './api.ts'"), and the untranslated-text fixture ("expected [] to include 'lingui(no-unlocalized-strings)'") | `make PYTHON=python verify` |
| 12 | 2026-10-06 | (a) `client.test.ts`: "expected 404 to be 200"; (b) the view tests before the views: "Failed to import test file", then axe "target-size: All touch targets must be 24px large"; (c) the end-to-end tests: 4 of 18 failed on a test selector, then the sign-out test before `prompt=login`: "expected null to be 'login'" | `make PYTHON=python verify` (twice in a row: 95 tests and 18 end-to-end tests) |
| 13 | 2026-10-06 | `E2E_TARGET=image` before the image: "net::ERR_CONNECTION_REFUSED at http://localhost:8280/"; then the build: "Tsconfig not found /src/tsconfig.base.json"; then 6 of 18 on an account missing from the development provider | `make PYTHON=python verify` and `make e2e-image` |

Step 1 notes: pnpm 12.8.0 (the only 12.x release 7 days old) installed on the machine; Node 26.10.0
comes from `devEngines.runtime`. The four packages hold only their `package.json` until a step gives
them code. `tsc` and Prettier fail on zero files but print no count (decision-13 point 6a asks for
both); the failure is what guards against a silent pass.

Step 2 notes: the checks are oxlint rules in `.oxlintrc.json` (`no-restricted-imports` per package,
`no-restricted-properties` for `sql.raw`), each proven by `tools/checks/repository-checks.test.ts` on
the fixtures in `tools/checks/fixtures/repository/`. The unlocalised-text check moved to step 11 (owner,
2026-10-05): `eslint-plugin-lingui` 0.16.0 brings `braces` 3.0.3 (GHSA-vfj7-8cjw-p6xm, high, no fixed
release), which `pnpm audit` refuses, and there is no client code to check before step 11. Rules on
the internals of server modules arrive with the modules (step 3 onwards), one fixture each.

Step 3 notes: settings are `HOMELAB_*` environment variables, checked by Zod in
`packages/server/src/config/config.ts`, which is their reference until the deployment guide (S10);
trusted proxies arrive with step 7. Readiness checks the data directory and the provider's discovery
document; the database joins it in step 5. `prefer-readonly-parameter-types` stays an error, with its
`treatMethodsAsReadonly` and `ignoreInferredTypes` options and Fastify's instance, request and reply and
`URL` allowed, since library objects cannot be made read-only.

Step 4 notes: the error shape is the first contract, `packages/contract/src/errors.ts`, imported as
`@homelab/contract/errors`. A route without a success and a `default` response is refused when it is
registered, which stops the server before it listens. `fastify-type-provider-zod` turns a type JSON
Schema cannot hold into `{}` by default (`unrepresentable: 'any'`); the app sets `'throw'`, and a test
proves it. The OpenAPI document is built in the tests from the real app; nothing serves it yet.
`FastifyError` joins the read-only exceptions of step 3. A test first asserted that the body did not
contain `42`, which a random request ID sometimes does; it now asserts that the body has no `id`.

Step 5 notes:

- **Audit exception** (owner, 2026-10-05): `pnpm-workspace.yaml` ignores GHSA-vfj7-8cjw-p6xm (`braces`
  3.0.3, high, no fixed release), brought by `micromatch` in `kysely-codegen` and `eslint-plugin-lingui`.
  `make verify` runs `pnpm run check:dev-only`, which fails if `braces` reaches the product's
  dependencies, so the exception holds for development tools only. `ignorePrune` drops it on
  `pnpm audit --fix` once a fixed release exists; until then it is checked at each step.
- `kysely-codegen` 0.20.0 declares `better-sqlite3` below 13 as its peer; it works with 13, and the test
  that the committed types match the migrations proves it at every run.
- Kysely runs SQLite migrations outside a transaction; `migrate` gives each its own, and a test proves a
  failed one leaves nothing behind. The backup before migrations arrives with backups (S10).
- **Measurements** on Node 26.10.0, Windows 11, an NVMe disk, WAL with `synchronous = FULL`
  (`packages/server/measure/`), in milliseconds, best of two runs:

  | Work | better-sqlite3 | node:sqlite |
  |---|---|---|
  | 20 000 inserts with FTS5, one transaction | 595 | 534 |
  | 20 000 point reads | 386 | 257 |
  | 1 000 FTS5 searches, top 20 of about 500 matches | 341 | 446 |
  | 1 000 single-row commits | 1 893 | 1 885 |

  Both are far inside NFR-001 and NFR-002 (a point read under 0.03 ms, a search under 0.5 ms, a commit
  under 2 ms), and neither is faster across the board. `node:sqlite` no longer prints an experimental
  warning on Node 26. `better-sqlite3` stays (decision-11 point 8); moving to `node:sqlite` to drop the
  native module would be a new decision, with no performance reason today.
- Validating a 30-field response against its Zod schema adds no measurable time: 25 to 32 µs per
  injected request with or without it (decision-15, consequences).

Step 6 notes: the first table, `audit`, with triggers that abort any update or delete; `withAudit`
(`packages/server/src/audit/audit.ts`) runs a change and inserts its entry in one transaction, the entry
built from identifiers and names only. Entries are kept forever, the default of FR-D-10; a configured
retention needs a purge that the triggers allow, and moves to S4 (owner, 2026-10-05).

Step 7 notes:

- Sign-in: `/auth/login` stores the state, PKCE verifier and nonce in `sign_ins` and binds the state to
  the browser with a ten-minute cookie on `/auth`; `/auth/callback` takes them back once, so a callback
  from another browser is refused. The member's name, e-mail and groups come from the ID token's claims;
  a provider that sends groups only from its user-info endpoint would need that call added (AC-A-02-1,
  S10). Scopes are a setting (`HOMELAB_OIDC_SCOPES`, default `openid profile email groups`).
- Every successful sign-in is recorded through the audit writer (`member.sign-in`, FR-D-07).
- A page (any GET outside `/api/`, `/auth/` and `/health/`) asked with no session goes to
  `/auth/login`; the API answers 401. Test routes moved under `/api/` accordingly.
- HTTP to HTTPS (AC-NFR-010-1) happens only when trusted proxies are set
  (`HOMELAB_TRUSTED_PROXIES`): without one the original scheme is unknown, and redirecting would loop.
- A provider over plain HTTP is accepted only on this machine (development, tests); there,
  `openid-client`'s `allowInsecureRequests` is used, which the library marks deprecated only to make it
  stand out. The one `oxlint-disable-next-line typescript/no-deprecated` in `identity.ts` carries that
  reason; the owner accepted it on 2026-10-06, never in production: with `NODE_ENV=production` the
  configuration refuses a provider over plain HTTP wherever it runs, and a test proves it.
- On 2026-10-06 `pnpm audit` found GHSA-68fv-2mgg-jv7q (`source-map-js` 1.2.1, high, through
  vitest > vite > postcss); 1.2.2 fixes it but was six days old, so it is installed through a named
  exception in `minimumReleaseAgeExclude` (decision-9 point 4), to remove once it is seven days old.
- `Kysely`, `Transaction`, `IncomingMessage` and `ServerResponse` join the read-only exceptions.

Step 8 notes: sessions end after `HOMELAB_SESSION_HOURS` (8 by default), measured with an injected clock.
A page asked with no session goes to `/auth/login?returnTo=<the page>`; only a path inside the system
is kept (not `//host`, not a backslash, not another origin), anything else returns to `/`.
`POST /auth/logout` deletes the session, clears the cookie, records `member.sign-out`, and calls nothing
at the provider; with no live session it records nothing. A test first had `'/\evil…'` where it meant a
backslash, which JavaScript reads as `/evil…`; it was corrected before the step closed.

Step 9 notes: every request other than GET, HEAD and OPTIONS is refused with 403 when `Sec-Fetch-Site`
says `cross-site` or `same-site`, or, without Fetch Metadata, when `Origin` names another origin; a
request with neither header comes from no browser and passes (agents and git hosts authenticate with
their own tokens). Sign-in is limited per address (`HOMELAB_SIGN_IN_LIMIT` a minute, 20 by default)
with `@fastify/rate-limit`, kept in memory, which suits one process (decision-1); a refusal is 429 with
`Retry-After`. Comments, uploads, access requests and MCP get their limits in the slices that bring
them (NFR-012).

Step 10 notes: the API is `GET`/`POST /api/collections`, `GET`/`POST /api/collections/:id/documents`
(top level only until the tree, S2) and `GET /api/documents/:id`, with its contract in
`@homelab/contract/content`. `access.reaches` is the one rule: an owner reaches their personal
collections, an administrator the shared ones, nobody another's personal collection. What a member may
not reach answers 404, never 403, so its existence does not show (FR-A-11); creating a shared collection
as a member answers 403, an administration function refused (AC-A-06-2). Storage is always the database
until git collections (S3), and no route changes it. Every creation goes through the audit writer. The
authorisation matrix covers no session, member and administrator for each S1 endpoint; the other roles
of NFR-015 arrive with permissions (S2) and agents (S8).

Step 11 notes:

- The client (`packages/client`): Vite 8, React 19, TanStack Router with file-based routes (the
  generated `routeTree.gen.ts` is committed, with `.ts` extensions, and kept out of the formatter and
  linter), TanStack Query, Lingui 6 in English and Italian. The shell shows the language choice and,
  when the server runs a newer release, a prompt to reload; the screens are step 12.
- Lingui 6.8's macros need `@rolldown/plugin-babel` with `linguiTransformerBabelPreset()` under Vite 8;
  the documented `macroTransform` option belongs to a later release. A first build passed without it
  but left the macros untransformed, which would have failed in the browser; the bundle now carries
  message IDs. `failOnMissing` makes a build with a missing translation fail.
- `make verify` runs `lingui check sync` (catalogs match the code, nothing written) and
  `lingui check missing --verbose` (names every missing text, AC-NFR-021-1), and builds the client.
- The member's language is stored on the server (`PUT /api/me/language`, migration 0004); a new member
  has none, so English (AC-G-13-1, server part; the screens in step 12).
- `api` throws `ApiError` from the error shape and, after one answer from a newer release, refuses to
  call again and tells the shell (AC-NFR-044-1, S1 part).
- Unlocalised JSX text: `eslint-plugin-lingui` through oxlint's JS plugins, on the client's `.tsx`
  files, told which functions and attributes hold no visible text (language codes, selectors, query
  keys, API paths); its `braces` is covered by the audit exception of step 5.
- Reviewed by the owner on 2026-10-06 after a check at primary sources: `react/react-in-jsx-scope` is
  off, as React's own announcement of the automatic JSX runtime and oxlint's documentation advise. The
  one `oxlint-disable-next-line typescript/no-unsafe-type-assertion` in `api.ts` stays, the trust
  boundary of decision-15 point 4, and the module exposes only endpoint functions typed from the
  contract (`api.me()`, `api.createCollection()`…), so no caller can pick a type for an answer: the
  weakness of "return-only generics" that TanStack Query's maintainer warns against.
  `RequestInit` and `Response` join the read-only exceptions.
- Lingui 6.9's native macro transform was tried on 2026-10-06 (owner) and left: 6.9.0 passes the module
  ID with its query to the transformer, so TanStack Router's split modules (`?tsr-split=…`) fail to
  parse (lingui/js-lingui#2702, fixed but not released). Lingui stays at 6.8 with Babel; moving to the
  native transform waits for a fixed release seven days old.

Step 12 notes:

- The server serves the client: `/assets/*` (immutable, file names carry their hash) and `index.html`
  for any other page with a session, through our own routes with response schemas (`@fastify/static`
  with `serve: false`); `HOMELAB_CLIENT_DIR` names the build.
- Local development and end-to-end tests use the OIDC provider of tests on its own
  (`packages/server/src/test/oidc-provider.ts`), with synthetic accounts to pick from on a page.
- Screens are views on React Aria Components, fed by route containers (TanStack Query); every view
  state has a component test in Chromium (Vitest browser mode) with an axe WCAG 2.2 AA check. Plain
  styling until the design iteration (D), except 24-pixel targets and a visible focus.
- End-to-end (`make e2e`, in `make verify`): the S1 exit, an administrator's shared collection, and the
  language kept across a sign-out, on Chromium, Firefox and WebKit at 1280 and 360 pixels wide, axe on
  every screen; `e2e/serve.ts` starts the provider and the server on a fresh data directory.
- Signing out sends the member to `/auth/login?prompt=login`, so the provider, whose session stays
  (FR-A-05), shows its login instead of signing the same person in unseen.
- Lessons of the tools: React Aria 1.21 replaces `Radio` with `RadioField` and `RadioButton`; Vitest's
  browser `toHaveTextContent` compares whole texts; Lingui catalogs keep no line numbers, so moving
  code does not put them out of sync; Lingui's Babel macro plugin is handed its configuration, since
  Vitest runs from the repository root.

Step 13 notes:

- The image (`Dockerfile`): `node:26.10.0-trixie-slim` pinned by digest, git and an SSH client, the
  `node` user, data in `/data`, a health check; only the server's production dependencies, with no
  test, development or measurement file (checked: no `oidc-provider`, `kysely-codegen`, `vitest` or
  `typescript` inside; 65 MB of application, 409 MB in all). With `NODE_ENV=production` it refuses a
  provider over plain HTTP even on loopback.
- `deploy/compose.yaml` is the reference installation, with Caddy as an option (`--profile caddy`) at a
  fixed address that `HOMELAB_TRUSTED_PROXIES` names; `deploy/Caddyfile` serves HTTPS with automatic
  certificates and 10 MB bodies.
- `make e2e-image` runs the 18 end-to-end tests against the image behind Caddy, the development
  provider sharing the server's network so that browser and server reach it at the same address. It
  needs Docker and a few minutes, so it is not in `make verify`: it runs when the image changes and
  before a release. There the server runs with `NODE_ENV=development`, as the test provider speaks HTTP.
- Caddy is 2.11.4: 2.11.6 and 2.11.7 were younger than seven days and fix no known vulnerability
  (task-53).
- A test that a forwarded header from an untrusted address is ignored passed at once (Fastify's
  `trustProxy` already did it): it records the behaviour, with no RED.
- AC-NFR-040-1, S1 part: the same code ran with three identity providers (the tests', the development
  one, the image's) and sign-in limits of 3, 20 and 1000, by settings alone.
