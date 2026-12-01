# Testing

Status: Approved by the owner, 2026-10-05. Task: task-47.

How tests are written and run. The tools are fixed by decision-12; how a step goes from a failing test
to `main` is [`workflow.md`](workflow.md) §2. This guide says what each kind of test covers and how.

## 1. Rules already set

- **Test first**: every step starts from a test seen failing for the expected reason, and its RED
  output is recorded in the plan (`workflow.md` §2).
- **Every acceptance criterion has a test** that names it (AGENTS.md §12.1).
- **Every endpoint and MCP tool** has an authorisation test for each role of NFR-015.
- **A flaky test is a failing test**: recorded, and the work stops (`workflow.md` §3).
- **No check is made to pass by weakening it** (`workflow.md` §3).

## 2. Kinds of test

| Kind | Covers | Runs on | Tool (decision-12) |
|---|---|---|---|
| Unit | Domain rules, the editor schema, contracts, pure functions | Node, no I/O | Vitest |
| Integration | Routes, MCP tools, real-time hooks, storage, migrations, the audit writer | Fastify `inject()` and `injectWS`, real SQLite files and git repositories in temporary directories; a git host over SSH in a container (`packages/server/src/test/sshd`), skipped where Docker does not run | Vitest |
| Component | Every state of every view (empty, loading, error, read-only, editable; `frontend.md` §2), with an accessibility check: each state is a Storybook story, and the stories run as tests (decision-18) | Real Chromium | Vitest browser mode, Playwright provider, Storybook's Vitest addon and accessibility addon (axe-core, `wcag22aa`); `vitest-browser-react` for tests beyond a state |
| End-to-end | A member's path through the built application, real time with several browsers and an MCP client | Chromium, Firefox, WebKit; desktop and 360 px wide (NFR-050) | Playwright, `@axe-core/playwright` on every screen |
| Release | Sign-in against a second provider (AC-A-02-1); Safari on macOS | Before each release | Playwright; the second provider as a container; on a Mac, Playwright's WebKit or Vitest's WebdriverIO provider |

Each behaviour is tested at the lowest kind that can show it: a rule in a unit test, a route's
validation and permissions in an integration test, a screen's states in a component test. End-to-end
tests prove the paths a member walks, not every branch.

## 3. Names

A test's name starts with the criterion it verifies, then says the behaviour in words:

```ts
test('AC-A-01-1 sends the member to the provider with PKCE', async () => { … })
```

`tools/doclint.py` finds the criterion by its ID. A test that verifies no criterion (a module's own
detail) says the behaviour only. A test verifies at most one criterion; a criterion may need several tests.

## 4. What is real and what is not

- **Real**: SQLite, git, the file system, Fastify, Hocuspocus, the MCP SDK, the browser. We do not mock
  what we own or what runs in our process.
- **Test doubles only at the system's edges**: the identity provider is `oidc-provider` run by the tests
  (decision-12), never a hand-written fake; remote git hosts are local bare repositories; the clock is
  injected where time matters (session expiry, intervals), never waited for.
- **No network** beyond the local machine.

## 5. Test data

- **Synthetic only**: no real names, e-mail addresses, documents, tokens or credentials (AGENTS.md §9).
  `oidc-provider`'s users and groups are invented.
- **Each test makes what it needs** (a temporary data directory, a fresh database through the
  migrations) and leaves nothing behind; no test depends on another's order or state.
- **Builders over shared fixtures**: a small function that makes a valid object, overridden per test,
  instead of one large fixture file every test leans on.
- **Test-only code lives apart** and is never imported by the product; a check keeps it out of the
  production build (`frontend.md` §2), and `oidc-provider` never ships (decision-12).

## 6. Waiting

- Never a fixed sleep. A test waits for a condition: Playwright's and Vitest's retrying assertions, an
  event, a promise.
- Real-time tests wait for every participant to reach the same state, with a time limit that fails the
  test, not a delay that hopes.
- A test waits for the outcome it checks, never for a status that was already shown before its action
  ("Saved" from the change before): the page or the file read again until it holds the change (L-020).
- A document's text is read without the other people's cursors and names the editor draws among it.
- An end-to-end test that leaves state other tests would meet (many collections, a language) signs in with an
  account of its own (`developmentAccounts`: Carla, Ivy, Nina); the shared accounts' pages stay as every test
  expects them (S3b step 12).
- The six browsers run at once against one server, signed in as the same members: what one run does to a member
  (a notification marked read, the bell's count) another sees. A test names what it made with its project and the
  time (a document's title, a collection's name) and checks only those, never a count or a state another run may
  change (S5a step 10); a setting for everyone (the sharing approval) is left to the server's tests and stories.
- A test reaches the home, a new collection and another member's collection through `e2e/home.ts`: signed in by
  the bell, a collection made in the sidebar's dialog (a drawer at 360 px), its address given to the other
  browsers (S5b step 4).
- A reader's page says Read-only as soon as its ticket is known, before the text arrives: a test waits for the
  words it will act on (task-99).
- Opening a document waits up to 15 s for "Saved": under the whole suite SQLite's commits stop the server for
  hundreds of milliseconds on a busy disk (owner, 2026-10-14; task-90). What is checked after it keeps its own
  limits.
- A caret is placed by a click, the typing done by keyboard: Home and End do not land the same in every
  browser.

## 7. Custom checks

A new repository check (boundaries, no `sql.raw`, unlocalised text, routes without response schemas) is
first shown failing on a deliberate violation, kept as a fixture (`workflow.md` §2, decision-13); a
check that scans files fails when it scans none (decision-13).

## 8. What runs when

| Command | Runs |
|---|---|
| `make verify-fast` | Documentation checks, type check, lint, format, unit, integration and component tests, each Vitest project alone, the server's first (L-019) |
| `make verify` | All of the above, the frozen-lockfile install and `pnpm audit` (decision-9), the client build, and the end-to-end tests with their accessibility checks (`make e2e`) |
| `make e2e-image` | The end-to-end tests against the container image behind Caddy; needs Docker; when the image changes and before each release |
| `make linux-tests` | The server's tests on Linux with the image's Node, AC-NFR-014-2 included, which Windows skips; needs Docker; when the server's files or the image change, and before each release (task-118). The Dockerfile's `linux-e2e` stage runs the end-to-end tests on Linux WebKit, measured 2026-11-25 for task-71: AC-B-23-1 failed 6 of 6 and AC-B-22-2 5 of 6 passed, so their WebKit fixme stays |
| `make desktop`, `make desktop-linux` | The desktop app's installers built, as `make` builds them for a release: on Windows the installer installed silently for the account, started, signed in by local mode, written to and removed; on Linux, in the Dockerfile's `desktop-linux` stage, the AppImage started under a virtual display and written to (`packages/desktop/src/installed.test.ts`); not in `make verify`, since each downloads Electron and the packager's tools; when the desktop app, the server's packages or the client change, and before each release (S12 step 8) |
| `make measure` | The performance targets (AC-NFR-001-1 to AC-NFR-004-1), ten minutes each: the release image started with 1 CPU and 1 GB on data `packages/server/measure/seed.ts` wrote (10,000 documents, 20 members signed in), the load run from outside it by `measure/load.ts`, so that only the server spends them; then five times the load with 4 CPUs and 4 GB. Every `make verify` runs the same targets' tests in the server's process for seconds (`NFR_SECONDS`, `NFR_SCALE`); a measure there counts the test's clients too, which is why the release measure runs outside. Needs Docker; about 75 minutes; before each release (S10 step 1) |
| `make release` | The release, nothing published (S10 step 4): both desktop installers built and checked (`make desktop`, `make desktop-linux`), the image tagged `IMAGE:<version>` (`IMAGE` the registry's path, `homelab` by default), and `release/<version>` with the installers, `homelab-<version>-deploy.tar.gz` (the Compose file naming the image, the settings to fill in, the Caddyfile; the same bytes from the same commit), `RELEASE-NOTES.md` from `docs/releases/<version>.md`, and `SHA256SUMS`; about 25 minutes |
| Release suite | The release kind of §2, before each release (release checklist) |

Every end-to-end spec takes its `test` from `e2e/policy.ts`, which fails a test on any content security
policy violation in any browser context it opens (decision-23); a context a test makes itself is given to
its `watch`. The browser test projects run from the client's folder and bundle their dependencies first
(`vitest.config.ts`, `prebundled`): a "Failed to resolve dependency" or "new dependencies optimized" in a run
is a defect, fixed when seen (L-019).

Coverage is measured and shown in the report, never enforced as a minimum: every criterion already
has its test, and a minimum invites tests written for the number (owner, 2026-10-05).

Local development: `pnpm --filter @homelab/server dev:idp` starts the development identity provider
(port 9000, synthetic accounts to pick from), `pnpm --filter @homelab/client build` builds the client,
and `pnpm --filter @homelab/server dev:server` serves both on http://localhost:8080 with the settings of
`packages/server/dev/dev.env`.

Set-up, once per machine: install the pnpm release named in `package.json` (`packageManager`), then
`pnpm install`, which also downloads the project's Node 26 (`devEngines.runtime`) without changing the
machine's own Node; Playwright's browsers come with `pnpm exec playwright install --with-deps` once
Playwright arrives. Every check fails when it finds nothing to check (decision-13 point 6a); oxlint and
Vitest also print how many files they checked, `tsc` and Prettier stop with an error instead.
