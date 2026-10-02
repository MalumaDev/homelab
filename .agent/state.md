# State

Updated 2026-10-02.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-18: G2 opened; discovery's open questions frozen; merged branches are deleted by the agent.
Earlier iterations: tasks 1 to 17 (`backlog task list --plain`).

## Next

1. Write the requirements one area at a time (A to G of `docs/requirements/scope.md`), each
   reviewed by the owner before the next.
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
