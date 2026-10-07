# State

Updated 2026-10-07.

## Phase

G5, implementation: the owner approved the G4 to G5 gate on 2026-10-05. S1 is done
(`docs/plans/s1-walking-skeleton.md`, task-48); the design iteration (D) comes next.

## Where work stands

- `main` holds every G4 decision S1 needs, all accepted: decision-9 (Node 26; its point 2 superseded by decision-16, pnpm 12), decision-10
  (Fastify 5), decision-11 (Kysely), decision-12 (Vitest, Playwright, axe-core, oidc-provider),
  decision-13 (TypeScript 7, oxlint, Prettier), decision-14 (TanStack Router and Query), decision-15
  (Zod 4 contract, responses validated on the server, NFR-016, NFR-044). Their state is in
  `.agent/decisions-pending.md`.
- `docs/engineering/backend.md`
  and `testing.md` approved by the owner (pnpm workspace, UUID v4 identifiers, coverage shown not
  enforced), task-47 *Done*.
- The S1 plan (`docs/plans/s1-walking-skeleton.md`), **approved** 2026-10-05, 13 steps,
  subtasks task-48.1 to task-48.13 (*To Do*); task-48 *In Progress* until S1 is done. OQ-032 resolved
  into personal collections, invitations and emergency access (FR-B-16, FR-B-17, FR-A-19, FR-A-20,
  FR-A-06 changed); the release suite (AC-A-02-1) moved to S10. No branch open.

## Next

1. S1 is on `main` and closed (plan Done, 2026-10-06; task-48 *Done*). No branch open.
2. Open from S1, as tasks: task-51 (remove the `source-map-js` release-age exception from 2026-10-07
   14:08 UTC), task-52 (Lingui's native macro transform), task-53 (Caddy's latest release), task-54
   (the `braces` audit exception).
3. The design iteration (D): plan `docs/plans/d-design-iteration.md` approved 2026-10-06 (task-55,
   subtasks task-55.1 to task-55.5). Step 1 done: direction A, decision-17 accepted 2026-10-06
   (`docs/design/`); FR-F-11, FR-F-12, FR-G-16 added, OQ-033 resolved. Step 2 done 2026-10-07: the shell, home and tree (`docs/design/shell.html`), look A kept; FR-B-18
   (titles up to 100 characters; code in S2, task-58); `doclint` duplicate-ID fix merged (task-57).
   Step 3 done 2026-10-07: the document and the editor in the same prototype; palette A kept after three
   proposals; FR-E-14 (the home's greeting). Step 4 done 2026-10-07: search, sharing, roles per shared collection,
   git inside collections, descriptions, icons, person cards (FR-A-07 changed; FR-B-19, FR-B-20, FR-E-15, FR-G-17;
   OQ-034 open). Next: step 5, administration, then the plan's closure.
4. Decision 18 (stemmer package) waits for S6.

## How the owner works with agents

- Reports in Italian; repository artifacts in English (AGENTS.md §2, §12).
- Decisions one at a time; each checked at primary sources before it is proposed (L-002), and often
  checked again in depth on request; the owner answers with "accetto …, merge e via con …".
- "merge" in the owner's words means: the agent merges into `main` and deletes the branch
  (AGENTS.md §13, workflow.md §5).

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- The owner's reverse proxy is NetBird's (decision-8); its open points are checked at installation.
