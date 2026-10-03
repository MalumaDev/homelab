# State

Updated 2026-10-03.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-25: area E (Working together) written: FR-E-01 to FR-E-13, UC-016 to UC-018, 14 acceptance
criteria; KP-007 found (legacy notifications ignore the recipient's permissions); OQ-023 and OQ-024
raised. Before it: areas A to D (task-20 to task-24). Earlier iterations: `backlog task list --plain`.

## Next

1. The owner reviews area E and answers OQ-023 and OQ-024; then area F (Finding). Areas are written one at
   a time (A to G of `docs/requirements/scope.md`), each reviewed before the next.
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
