# State

Updated 2026-10-03.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-23: area C (Writing) written: FR-C-01 to FR-C-12, UC-010 to UC-013, 17 acceptance criteria;
KP-006 found (legacy uploads served without a permission check); OQ-018 to OQ-020 raised. Before it:
areas A and B (task-20 to task-22). Earlier iterations: `backlog task list --plain`.

## Next

1. Area D (History and audit). Area C is reviewed; OQ-018 to OQ-020 answered on 2026-10-03. Areas are written one at
   a time (A to G of `docs/requirements/scope.md`), each reviewed before the next.
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
