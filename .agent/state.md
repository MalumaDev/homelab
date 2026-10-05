# State

Updated 2026-10-05.

## Phase

G4, implementation planning: the owner approved the G3 to G4 gate on 2026-10-03, with the slice order
of `docs/plans/implementation-plan.md`. No production code until the G4 to G5 gate (AGENTS.md §5).

## Where work stands

- Branch `decisions/decision-15-contract`, not merged. It holds:
  - **decision-15** (API contract: Zod 4 shared by server, client and MCP; responses validated on the
    server; no client-side response validation; version guard), status **proposed**, task-45 *In
    Progress*; checked in depth on 2026-10-05 (findings 7 to 13: the MCP SDK takes any Standard Schema,
    every route must declare a `default` response, the Fastify fork as fallback);
  - the fixes of task-46 (*In Progress*), from a cold-start test: this file, the merge rule (AGENTS.md
    §13), the decision lifecycle (AGENTS.md §11.2), NFR-044 for the version guard, the plan's status,
    `frontend.md` §8, branch areas in `workflow.md` §5.
- Accepted G4 decisions: decision-9 (Node 26, pnpm 11), decision-10 (Fastify 5), decision-11
  (Kysely), decision-12 (Vitest, Playwright, axe-core, oidc-provider), decision-13 (TypeScript 7,
  oxlint, Prettier), decision-14 (TanStack Router and Query). Their state is in
  `.agent/decisions-pending.md`.

## Next

1. The owner accepts or rejects decision-15 (and NFR-044); then the accept commit on this branch, the
   merge on the owner's word, task-45 and task-46 *Done*.
2. The engineering guides S1 needs: `docs/engineering/backend.md` and `testing.md`.
3. The S1 plan (`docs/plans/`, steps with the failing test each starts from, its parent task and
   subtasks); then the G4 to G5 gate report.
4. Decision 16 (stemmer package) waits for S6.

## How the owner works with agents

- Reports in Italian; repository artifacts in English (AGENTS.md §2, §12).
- Decisions one at a time; each checked at primary sources before it is proposed (L-002), and often
  checked again in depth on request; the owner answers with "accetto …, merge e via con …".
- "merge" in the owner's words means: the agent merges into `main` and deletes the branch
  (AGENTS.md §13, workflow.md §5).

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- The owner's reverse proxy is NetBird's (decision-8); its open points are checked at installation.
