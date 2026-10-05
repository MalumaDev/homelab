# Workflow

Status: Approved by the owner, 2026-10-02. Task: task-8.

## 1. Before code

- **No code without a recorded requirement.** A change serves an `FR-`/`NFR-`
  and closes acceptance criteria written beforehand.
- **A slice starts from its plan, never from its code.** The plan lists steps.
  Each step names the failing test it starts from, the requirement or
  criterion it serves, and its verification.

## 2. The TDD step

This replaces the generic EXECUTE for code in AGENTS.md §6.

1. Work on a short-lived branch from `main` (see §5), under the step's task, moved to
   *In Progress* (AGENTS.md §11.1).
2. Read what the step cites: requirement, acceptance criteria, decisions
   (AGENTS.md §11.2), engineering guide.
3. **RED:** write the test first. Run it and **see it fail for the expected
   reason**. Keep the failing output: it is the step's evidence.
4. **GREEN:** make the smallest change that passes it. No more than the step
   describes.
5. **REFACTOR:** improve names and structure with the tests green. Do not skip
   this.
6. Run `make verify-fast` after each change and `make verify` before closing
   the step.
7. Commit test and implementation together, **staging by path**. Never
   `git add -A` or `git add .`.
8. Record the evidence in the plan, in the same commit: date, the RED output
   (one line), the GREEN command.

A new custom gate (a script or architecture test) is first shown failing on a
deliberate violation, which is kept as a fixture, before it is trusted on
clean code.

## 3. When verification fails

1. Classify the failure: environment, defect, gate misconfigured, documents in
   conflict, or non-deterministic.
2. At most **three** fix attempts. Then stop and report to the owner with the
   classification.
3. Documents in conflict: raise an open question with a proposed default. Do
   not pick silently.
4. Non-deterministic: a flaky test counts as a failing test. Record it and
   stop.

**Never make a check pass by:**

- disabling a rule or adding a suppression comment (`# noqa`, `# type: ignore`, `@ts-ignore`,
  `eslint-disable` or the like) without a written reason reviewed by the owner;
- skipping, deleting or weakening a test;
- lowering a threshold;
- deleting a violation fixture;
- bypassing a git hook (`--no-verify`);
- hand-editing a lockfile or generated code;
- changing a pinned version to dodge a failure.

## 4. Definition of done (per step)

- A test fails without the change and passes with it; the evidence is
  recorded.
- `make verify` passes locally.
- The affected documents are updated in the same change: specification,
  interfaces, decision, plan tick.
- Each acceptance criterion touched has a test named after it
  (its ID first, `testing.md` §3).
- Belief is not evidence: "it should work" does not close a step.

## 5. Branches

- `main` is always releasable, and changes only by merging a branch into it after `make verify`
  passed on that branch: the owner merges, or asks the agent to merge in so many words
  (AGENTS.md §13).
- Work happens on short-lived branches cut from `main`, named `<area>/<slug>`, e.g.
  `feature/…`, `fix/…`, `discovery/…`, `requirements/…`, `architecture/…`, `decisions/…`,
  `plans/…`, `docs/…`, `tooling/…`, `process/…`.
- Once a branch is merged, the agent deletes it with `git branch -d`, which refuses an
  unmerged branch (owner, 2026-10-02).
- The repository is local. The only remote is the one the owner configures; nothing is pushed
  anywhere else.

## 6. Commits

- **Conventional Commits** (owner, 2026-10-02): `<type>(task-<id>): <subject>`, with type one of
  `feat|fix|docs|test|refactor|chore|build|perf`. The scope is the task ID, which ties the commit
  to its task (AGENTS.md §11.1).
- **Subject:** a lowercase, behaviour-describing sentence; the whole first line ≤ 72 characters,
  e.g. `fix(task-12): a failed token refresh ends the session`.
- **Body:** explains *why*. For a step commit it includes the evidence.
- **One logical change per commit**, in dependency order: tooling before the
  code that needs it.
- **No assistant attribution** (AGENTS.md §13). No `Co-Authored-By` and no mention of the
  assistant. "Who wrote this" resolves to the person whose git identity made the commit.

## 7. Needs the owner's approval

- New dependencies or upgrades.
- Weakening a gate.
- Accepting a decision.
- Closing an open question.
- Changing requirements.
- Rewriting history.
- Adding, changing or removing a remote; merging into or pushing `main`.
- Anything touching other repositories. Those are read-only, exactly like the
  legacy project.

**Allowed without asking, inside an approved slice:** code and tests for the
current step, commits on the feature branch, pushing the feature branch to the owner's remote
once `make verify` is green (owner, 2026-10-02). Merging is the owner's, or the agent's when the owner asks for it (AGENTS.md §13).

## 8. Resuming a session

1. Run `git status` and read the branch. Stop on changes you did not make.
2. Read `.agent/state.md` and the tasks *In Progress* (`backlog task list -s "In Progress"`), then
   open the slice plan and find the first unticked step.
3. Run `make verify` before changing anything. If it is red, fix it first or
   report it.
