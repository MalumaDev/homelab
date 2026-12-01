# Lessons learned

Process lessons and loop changes (AGENTS.md §11). Newest last.

## L-001 A piped gate does not stop a commit (2026-10-03)

- **What happened:** `make verify | tail -1 && git commit …` committed with a failing `make verify`
  (task-29, commit `1a237ea`): the pipe's exit code is `tail`'s, not `make`'s.
- **Fix:** commit `802be84`.
- **Rule:** join the gate to the commit directly, `make verify && git commit …`, never through a pipe
  or `;` (AGENTS.md §12.1). Read the gate's output in a separate command if it is long.

## L-002 Check a decision against current sources before proposing it (2026-10-03)

- **What happened:** decision-1 was first proposed from memory and the legacy project. Checked online
  at the owner's request, one argument was wrong (Go has Yjs-compatible ports) and another did not
  decide anything (MCP SDKs exist for many languages); the deciding reason was missing (the editor
  schema on the server). Corrected in commit `a21a9a2`.
- **Rule:** before proposing a decision, search for current alternatives, their maturity and support,
  and cite the sources in the decision (AGENTS.md §11.2).
- **Refined (2026-10-03, decision-6):** comparison articles are not enough. Every claim a choice rests
  on (licence, maintenance, a feature) is checked at its primary source: the repository, the licence
  file, the official documentation. Two of three claims in decision-6 held; "Radix is no longer
  maintained", taken from articles, was wrong.

## L-003 A failed step must stop the chain (2026-10-03)

- **What happened:** a script that edits several files failed halfway (one expected string was
  already gone); the next commands were joined by newlines, not `&&`, so the commit ran with half the
  edits (commit `4cb4177`: decision-6 accepted and `frontend.md` updated, but not this file,
  `decisions-pending.md` or `state.md`). Fixed in the next commit.
- **Rule:** every step before a commit is joined with `&&`, the edit scripts included, as L-001 says
  for the gate.

## L-004 A check that scans nothing must fail (2026-10-04)

- **What happened:** checking decision-13 in depth showed that dependency-cruiser, run with TypeScript 7
  installed, analyses 0 modules and exits 0: the boundary check would have looked green while checking
  nothing. It was found by research, before any code.
- **Rule:** every check that scans files reports how many it scanned and fails at zero (decision-13);
  a new tool is tried on a deliberate violation before it is trusted (`docs/engineering/workflow.md` §2),
  and checked against the TypeScript version in use.

## L-005 Test that a new agent can resume (2026-10-05)

- **What happened:** an agent started with no context and read-only rebuilt the state from the
  repository alone. It got the phase, the open branch and the conventions right, but found
  `.agent/state.md` stale, the merge rule contradicting practice, the decision lifecycle unwritten, and
  a decision adding behaviour without a requirement. All fixed in task-46.
- **Rule:** update `.agent/state.md` in the same commit that changes what is open; before a gate, run
  the same cold-start test and fix what it finds.

## L-006 Check the latest major, not the version already known (2026-10-05)

- **What happened:** decision-9 (accepted 2026-10-03) chose pnpm 11 while pnpm 12 had been `latest`
  since 2026-08-26; the gate's risk check found it. The check had looked at the version it expected.
- **Rule:** when a decision names a tool's version, read the registry's `dist-tags` (`npm view <pkg>
  dist-tags`) and the release dates of the last two majors, and say in the decision why the chosen
  major is not the latest one, if it is not.

## L-007 A wrapper may change the defaults of what it wraps (2026-10-05)

- **What happened:** decision-15 relied on Zod's JSON Schema conversion throwing on types it cannot
  hold; `fastify-type-provider-zod` calls it with `unrepresentable: 'any'`, which turns them into `{}`
  silently. The step 4 test of that guarantee found it.
- **Rule:** a guarantee a decision takes from a library is proven by a test through the code that
  actually calls it, not by the library's own documentation.

## L-008 Take the date from the system, not from the conversation (2026-10-06)

- **What happened:** during S1 step 12 a plan entry was dated 2026-10-07 and the owner was told a
  release-age exception could already go; the system clock said 2026-10-06. Found at step 13, corrected.
- **Rule:** a date written in a document or a dated claim (a release seven days old, an exception that
  may go) comes from the system clock (`date -u`) at the time of writing.

## L-009 A check that keeps a set cannot see a duplicate (2026-10-06)

- **What happened:** in the design iteration a script that edits requirements ran twice and wrote FR-F-11
  twice; `doclint check` passed because it collected defined IDs in a set. Caught by reading the diff.
- **Rule:** a document that defines the same ID twice fails `make docs` (task-57). Scripts that edit
  documents check that the text they insert is not already there before writing.

## L-010 A legacy design document is a claim too (2026-10-06)

- **What happened:** step 1 of the design iteration and decision-17 took the legacy brief
  (`legacy:mockup/DESIGN.md`: cobalt, warm paper, system fonts) as the legacy look. The legacy application
  as built (`legacy:client/index.css`, `legacy:index.html:11`) is white and grey with a terracotta accent and
  Instrument fonts, as in its mockups. The owner noticed the screens did not look like the original.
- **Rule:** AGENTS.md §3 applies to design documents: before presenting a legacy look, read the legacy
  stylesheet and shell, and show the brief and the code side by side where they differ.

## L-011 A filtered gate output is not a passing gate (2026-10-07)

- **What happened:** in the design iteration, step 3, `make verify-fast` was run with its output filtered
  to a few lines and the commit made after it with `;`. Moving the mockup scripts into `.js` files had made
  oxlint fail (758 errors); three commits went in red. Found when the exit code was read; the scripts went
  back inline.
- **Rule:** AGENTS.md §12.1 point 2 holds for documentation commits too: `make verify-fast && git commit`,
  never a filtered run followed by `;`.

## L-012 Names shared across blocks collide silently (2026-10-07)

- **What happened:** the design prototype grew in blocks that share one page: three CSS class names and four
  translation keys were defined twice, and the later definition silently changed earlier screens (the home
  heading read "Collection “undefined” created."). Each was found by eye, one at a time, until a script
  listed every key defined twice.
- **Rule:** a check finds these, not a review. In the product, Lingui's catalogue and `lingui check` fail on
  a missing message, and Tailwind utilities avoid global class names; in a mockup that grows by blocks, run
  the key audit before showing it.

## L-013 "Go ahead with" is not "merge" (2026-10-07)

- **What happened:** after "via con task-51 e poi il piano S2", task-51's branch was merged into `main`
  without the word "merge"; AGENTS.md §13 allows a merge only when the owner asks for it in so many words.
  The change was small and verified; it was reported at once.
- **Rule:** a request to do work ends at a verified branch and a report; the merge waits for "merge".

## L-014 A guard that skips a write must test the place it writes (2026-10-07)

- **What happened:** steps 1 to 3 of S2a ticked "the step's evidence is in the plan", but the Evidence
  table stayed empty. The script that added each row skipped it when the plan already held `| 3 | `, and
  the Steps table above holds that text; nothing failed and the gate passed.
- **Rule:** an idempotence guard looks inside the section it writes to, not the whole file; and an
  acceptance criterion such as "the evidence is in the plan" is checked by reading the result before the
  task is set *Done*.

## L-015 A style that is never looked at can be missing for weeks (2026-10-08)

- **What happened:** S2a step 2 added Tailwind's Vite plugin as a dependency but never registered it, so
  no utility class had any effect. Every test passed: unit, stories with axe and end-to-end all look at
  roles, text and behaviour, and the tokens' colours still applied. It was found in step 9, when a tree
  row measured 0 wide.
- **Rule:** a step that brings in a styling tool leaves one test that fails without it (here the long-title
  story, whose title only overflows in a 16rem sidebar); and a new screen is looked at once, in a
  screenshot or the catalogue, before its step closes.
- **Again in step 10 (2026-10-08):** a screenshot showed that no React Aria state was ever styled
  (`selected:` generates nothing without React Aria's Tailwind plugin). The rule held: the screens were
  looked at before closing, and a story now fails when a chosen state looks like the others.

## L-016 A press on something that loads lazily can be lost (2026-10-08)

- **What happened:** S2b step 11's end-to-end test lost the press on an icon in the picker 3 times in 30
  under load: no request was sent. Lucide's `DynamicIcon` draws a placeholder and swaps in the icon when its
  module loads; when the swap came between pointer down and up, the element pressed had left the page and
  React Aria saw no press. Giving the results a fixed height was not enough.
- **Rule:** a button whose content is swapped in after it renders gives that content
  `pointer-events: none` (`*:pointer-events-none`), so the button itself is always what is pressed; a new
  end-to-end test is run under load (`--repeat-each 5`) before its step closes.

## L-017 An estimate written into a decision is checked like its facts (2026-10-08)

- **What happened:** decision-21's first correction put way A at "about a day more"; a second look at the
  work (an HTML-table reader holding blocks in cells, its hardening) put it at one to two weeks, and the owner
  chose another way. The libraries' facts had been checked at their sources; the estimate had not.
- **Rule:** an estimate that weighs between options in a decision names what it counts (the pieces of code and
  their hardest part), so the owner can check it like a fact; and what comparable products do is looked at
  before a requirement that departs from it is kept at a high cost.

## L-018 A page that grows makes the end-to-end suite show its limits (2026-10-12)

- **What happened:** with the editor on every document page (a 250 KB chunk and a WebSocket), the full
  end-to-end suite failed a different test in each of three runs: timeouts, browsers closed, axe past 30 s on
  WebKit, a page stuck after a download, a rare `ERR_NO_BUFFER_SPACE`. None was the editor's behaviour; the
  stories had also hidden a crash only a real page showed (the editor's view read before it was mounted).
- **Rule:** a step that makes every page heavier runs the full suite three times before it closes; a check
  that runs past its time on one browser is looked at for its cost (WebKit at density 2) before its time is
  raised; and a component that may be recreated is tested once in the real page, not only in its story.

## L-019 A test that times out is traced before anything is changed (2026-10-12)

- **What happened:** in S3a step 7, `emoji-text`'s first story timed out at 15 s in every full run and passed
  alone. A fix guessed from the symptom (a request that hangs, a connection limit) would have been wrong: a
  Playwright trace (`vitest run --browser.trace=retain-on-failure`) showed the play starting 14 s into the
  test, its time spent loading modules cold while the server's tests and both browser projects ran at once.
  Separately, the client was written before its tests, and its first real page found a defect no story could
  (the editor made again on every render).
- **Found later (S3a step 9):** the time was Vite's: twelve entries of the stories project's `optimizeDeps`
  (`zod`, the Tiptap extensions, `lowlight`) could not be resolved from the client, of which they are not direct
  dependencies; with a cold cache (after any change to the lockfile or configuration) Vite found them
  midway, bundled them and reloaded, and the test in flight paid for it. Named through their owners
  (`@homelab/editor-schema > @tiptap/starter-kit`), two cold runs passed in full. In step 10 the browser
  project was found to bundle nothing beforehand at all: rooted at the repository, not one entry resolved,
  React included; rooted at the client and given the same list (plus `react-dom/client`), both projects run
  cold with no reload. Running each project alone stays, as it costs little.
- **Rule:** a timeout is traced first, its time placed, and fixed where it is spent, never by raising the
  time (workflow.md §3); the server's tests run before the browser projects (`pnpm run test`); Vite's
  "Failed to resolve dependency" or "new dependencies optimized" in a test run is a defect, fixed when seen. A client
  change keeps the order of workflow.md §2, its story or real-page test failing first.

## L-020 A status shown is not the moment it is about (2026-10-13)

- **What happened:** in S3a step 8 the end-to-end test waited for "Saved" after a change, then read the share
  page; under load it missed the change, because "Saved" still showed from before it. The export and the share
  page also read the stored copy, written 2 s after a change, so they missed the last words typed: a defect the
  same test found (fixed: a document open in real time is read from memory, AC-B-24-4).
- **Rule:** a test waits for the outcome it checks (the page or the file holding the change, read again until
  it does), never for a status that was already true before the action; and what a member takes away is read
  from where the latest state is.

## L-021 The review catalogue is built with its flag, and published without U+FFFD (2026-10-13)

- **What happened:** in S3b step 7 a plain `storybook build` made 1,948 files (every Lucide icon a chunk), past
  what one artifact version holds; with `CATALOGUE_REVIEW=1` (`.storybook/main.ts`) it made 95. The publish was
  then refused because the editor's chunk and the preview's hold a literal U+FFFD from Yjs's own code.
- **Rule:** the catalogue is built with `CATALOGUE_REVIEW=1 pnpm exec storybook build`, and each literal U+FFFD
  in the built `.js` files is replaced by the escape `�` (the same string to JavaScript) before publishing.

## L-022 Vitest runs `afterEach` before `onTestFinished` (2026-10-13)

- **What happened:** `test/collab.ts` closed the clients and the server in `onTestFinished`, believing it ran
  before the database's `afterEach` cleanup; it runs after. When a test failed with members connected, their
  messages reached a closed database (`driver has already been destroyed`). Checked with a throwaway test.
- **Rule:** what must end before the database closes is registered with `onCleanup` (`test/app.ts`), whose
  cleanups run last first; `onTestFinished` only for what may outlive the database (temporary directories).

## L-023 An unsteady end-to-end test is measured, not retried (2026-10-14)

- **What happened:** in S3b step 12 the exit test failed at random. Three guesses (the test's waits) fixed
  symptoms; the causes came from measuring: WebSocket opens and closes on both sides and the stack of who closed
  (every document page connected twice, since S3a); a deterministic reproduction built from what differed in the
  whole suite (an administrator's many collections put the people field at the foot of a long page, where WebKit
  lost the choice); the server's event-loop delay and the time of its hooks (SQLite's fsync stopping the server
  under the suite's disk load, task-90). Each fix then had its RED: the check failing without it.
- **Rule:** after one failed guess, instrument (both sides of a connection, `monitorEventLoopDelay`, the page's
  state at the failure) and build a reproduction that fails every time before changing code; a Playwright
  screenshot covers only the default page, so a test with its own browser contexts captures its pages itself.

## L-024 A gate that fails at random blocks work it cannot judge (2026-10-14)

- **What happened:** a commit of S4's plan, documents only, failed `make check` twice: six Firefox tests hung
  for 15 minutes, then S3a's exit test failed on Firefox under the whole suite. Nothing in a markdown plan can
  make a browser test fail; the suite is unsteady under load on the workstation (task-88, task-90).
- **Loop change (owner, 2026-10-14, AGENTS.md §12.1):** a commit of documents and task files only joins
  `make verify-fast` (the documents' checks and every unit, integration and component test); code still joins
  `make check`. Undone when task-92 makes the end-to-end suite steady.
- **Undone (owner, 2026-10-14):** task-92 found the cause (playwright#42731, L-025); every commit joins
  `make check` again.

## L-025 A reproduction without the app, then the tool's own tracker (2026-10-14)

- **What happened:** task-92's Firefox failures looked like load (they came under the whole suite). Measured, the
  server never stalled; the trace showed a page fully loaded whose `goto` never resolved. Cut down step by step
  (a second page of a context, then a plain HTTP server, then one header with and without) the failure became
  24 to 29 of 60 against 0 of 60, and that header named the upstream bug at once: playwright#42731, fixed in the
  next release.
- **Rule:** once a reproduction no longer needs the app, search the tool's tracker with what it narrowed to, and
  prove the fix on the reproduction (old and new version, same harness) before upgrading.

## L-026 What a story cannot see, the exit test finds: a page reached, not a component alone (2026-10-15)

- **What happened:** S4's exit test found three defects every story had passed: the account menu stayed open
  over the page its link led to (a story stops at the link); focus fell out of the history dialog once the
  restore's question went (a story's arguments never change); and a git document said Read-only for seconds
  while its ticket brought in outside changes (only a real server is slow there).
- **Rule:** a control that disappears hands focus to what replaced it, and a popover's link closes the popover;
  a component's story that ends a flow asserts where focus is and that what was open is closed.


## L-027 Lingui's `t` works only where `useLingui()` gives it (2026-10-16)

- **What happened:** S5a step 9's card named roles from a helper that took `t` as a parameter; the macro does not
  transform a `t` it did not see come from `useLingui()`, so every role came out empty, with no type error, no
  lint and no missing translation. A story's assertion on the role's word found it.
- **Rule:** words are made where `useLingui()` is called, in the component itself; a helper takes the words, never
  `t`.

## L-028 A failed gate leaves the staging area full (2026-10-22)

- **What happened:** S5b step 7's files were staged for a commit whose `make check` failed (a new Storybook
  advisory); the upgrade's commit that followed, staged by path, took them too, so `5a87028` holds the step under
  the upgrade's message. History was left as it is, the next commit naming where the step went.
- **Rule:** after a failed gate, `git status --short` before the next commit; a commit that must hold only some
  files starts from `git restore --staged .` and stages those by path.

## L-029 Text an end-to-end test needs is pasted, not typed (2026-11-10)

- **What happened:** S6b's exit typed 90 lines one by one; under the full gate WebKit desktop took 49 s to 60 s of
  its 90 s, then twice more than 90 s, while it passed alone (24 s). A paste event made by a script works in
  Chromium and WebKit but Firefox ignores it. Pasting through the editor's own `view.pasteText` takes 15 s, the same
  in every browser (task-105.16).
- **Rule:** an end-to-end test types only what it checks being typed (an input rule, a menu by `@` or `/`); text it
  merely needs is pasted through the editor. And a document opened is typed in only once it says Saved.

## L-030 A merge chained after the reading of a log, not after the gate (2026-11-23)

- **What happened:** 2026-11-23, the gate of task-110 ran in the background as `make check … && git commit …; grep …
  log`: the gate failed, the commit did not happen, and the command exited 0 because the trailing `grep` did. Read
  as a pass, a merge followed: `git merge --no-ff` of a branch with no commit merged nothing and the branch was
  deleted, the task set Done. Nothing reached `main`; the change was still in the working tree and was put back on
  its branch, the task set back to In Progress.
- **Rule:** a gated command ends with the gate's chain (`make check && git commit …`), nothing after it; its log is
  read in a separate call. Before a merge, the branch's last commit is checked to be the step's.

## L-031 A contract module with zod schemas breaks the page's security policy (2026-11-24)

- **What happened:** S9b step 5's gate failed in every end-to-end test: `script-src eval` reported from the client's
  `appearance` chunk. The client imported a function from `@homelab/contract/appearance`, whose zod object schemas,
  made as the module loads, try `new Function` to see whether they may compile themselves; the strict CSP
  (decision-23) refuses it and reports it.
- **Rule:** the client imports only types from a contract module that makes zod schemas; values it needs at run time
  (rules, limits, pure functions) live in a module without zod (`appearance-rules.ts`). Stories do not catch it: only
  the end-to-end policy watch does, so run one end-to-end spec before the full gate when the client starts importing a
  value from `contract`.

## L-032 A document's text on the page is not the editor connected (2026-11-27)

- **What happened:** S8's exit failed now and then (task-121): an agent's change arrived without the agent shown
  present. Measured with a probe in the server: the change reached the server 100 ms before the member's real-time
  connection, while the test already saw the text, shown by the page from the stored markdown while it loads.
- **Rule:** a test that has someone else change a document a member has open first waits for the member's editor to
  be connected: the text inside the `Document` textbox and the bar saying "Saved", never the text alone.

## L-033 A new workspace package breaks the image, and the gate does not build it (2026-11-28)

- **What happened:** S12 step 3 added `packages/desktop`; the Dockerfile's `build` stage copies each package's
  `package.json` by name before `pnpm install --frozen-lockfile`, which then refused the lockfile that names the new
  one. The server's image did not build for a day, and no gate said so: `make verify` builds no image; `make
  desktop-linux` found it in step 8.
- **Rule:** a change that adds a workspace package copies its `package.json` into the Dockerfile's `build` stage in
  the same change (installing it there or filtering it out), and builds the image once (`make linux-tests` or
  `make e2e-image`) before the step closes.

## L-034 The release image did not start for seven weeks, and nothing ran it (2026-11-28)

- **What happened:** S3a step 3 (2026-10-12) made the server import `@homelab/editor-schema`; the Dockerfile's last
  stage copies the server's and the contract's folders by name, not the new one, so the release image stopped at
  start with `ERR_MODULE_NOT_FOUND`. The image built, so L-033's rule did not catch it: no gate started it, and
  `make e2e-image` was not run again until S10 step 1's measure started the image and found it.
- **Rule:** a change that makes the server import another workspace package copies that package into the
  Dockerfile's last stage in the same change, and starts the image once (`make e2e-image`) before the step closes;
  the release checklist starts the image (S10 step 8).

## L-035 A stash of staged files left the commit without them (2026-12-01)

- **What happened:** to time a test without the search workers, three staged files were put aside with
  `git stash push <paths>` and taken back with `git stash pop`; the pop restored the files' changes in the working
  tree but not in the index, so the next commit held the workers without the server's wiring. The gate had passed on
  the working tree, which had it; only the checkout to merge showed the difference.
- **Rule:** never stash to try something on a branch with staged work: copy the file aside and back instead. Before a
  commit, `git status --short` shows no ` M` (changed, not staged) on a path meant to be in it.
