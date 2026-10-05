# State

Updated 2026-10-05.

## Phase

G4, implementation planning: the owner approved the G3 to G4 gate on 2026-10-03, with the slice order
of `docs/plans/implementation-plan.md`. No production code until the G4 to G5 gate (AGENTS.md §5).

## Where work stands

- `main` holds every G4 decision S1 needs, all accepted: decision-9 (Node 26, pnpm 11), decision-10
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

1. Branch `docs/gate-g5-coherence` (task-49): inconsistencies fixed, gate risks checked
   (`implementation-plan.md`, Risks); then branch `decisions/decision-16-pnpm-12`
   (task-50): decision-16, pnpm 12, proposed; the owner accepts it, merges, and decides the transition.
2. After the gate: S1 step 1 (task-48.1).
3. Decision 17 (stemmer package) waits for S6.

## How the owner works with agents

- Reports in Italian; repository artifacts in English (AGENTS.md §2, §12).
- Decisions one at a time; each checked at primary sources before it is proposed (L-002), and often
  checked again in depth on request; the owner answers with "accetto …, merge e via con …".
- "merge" in the owner's words means: the agent merges into `main` and deletes the branch
  (AGENTS.md §13, workflow.md §5).

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- The owner's reverse proxy is NetBird's (decision-8); its open points are checked at installation.
