# State

Updated 2026-10-03.

## Phase

G2, requirements baseline: the owner approved the G1 to G2 gate on 2026-10-02. The G1 documents
are approved; assumptions and constraints moved to `docs/requirements/`, and
`docs/requirements/open-questions.md` is the canonical list.

## Last iteration

task-28: non-functional requirements NFR-001 to NFR-050 with acceptance criteria, mapped to scope
capabilities; `glossary.md` replaces `domain-model.md` as glossary; OQ-028 raised (the proposed
numbers). Before it: areas A to G (task-20 to task-27). Earlier iterations: `backlog task list --plain`.

## Next

1. The owner answers OQ-028 and reviews the G2 documents; then propose the G2 to G3 gate
   (`make g2-exit` passes).
2. `docs/engineering/frontend.md` §7, still open, is needed by G3.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
