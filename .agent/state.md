# State

Updated 2026-10-02.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-20: area A (Access) written: FR-A-01 to FR-A-18, UC-001 to UC-004, 27 acceptance criteria;
OQ-013 and OQ-014 raised. Before it: G2 opened (task-18); capabilities without requirements warn
until `make g2-exit` (task-19). Earlier iterations: `backlog task list --plain`.

## Next

1. Area B (Organising content). Area A is reviewed and its questions answered (task-21). Areas are written one at
   a time (A to G of `docs/requirements/scope.md`), each reviewed before the next.
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
