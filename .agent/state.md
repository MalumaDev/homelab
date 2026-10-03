# State

Updated 2026-10-03.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-27: area G (Integrations and administration) written: FR-G-01 to FR-G-13, UC-021 to UC-023,
17 acceptance criteria; OQ-026 and OQ-027 raised. Every scope capability now has a requirement.
Before it: areas A to F (task-20 to task-26). Earlier iterations: `backlog task list --plain`.

## Next

1. Area G reviewed, OQ-026 and OQ-027 answered (FR-G-14 added). Next: the non-functional requirements,
   the glossary, and the G2 exit check (`make g2-exit`). Areas are written one at
   a time (A to G of `docs/requirements/scope.md`), each reviewed before the next.
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
