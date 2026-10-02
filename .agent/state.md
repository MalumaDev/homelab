# State

Updated 2026-10-02.

## Phase

G0, legacy discovery. All G0 documents exist ([docs/README.md](../docs/README.md)); the gate to
G1 has not been proposed.

## Last iteration

task-9: OQ-005 resolved, read and edit are separate permissions, inherited by default (CON-005);
OQ-006 raised. Before it: Makefile and `tools/doclint.py` adapted (task-7), the other project's
conventions removed and `docs/engineering/workflow.md` approved (task-8).

## Next

1. The owner answers OQ-006 (can a document widen what it inherits) and confirms or corrects
   ASM-001 to ASM-004.
2. Propose the G0 to G1 gate (AGENTS.md §5).

## Known gaps

- `make` is not installed on the owner's machine: the checks run as `python tools/doclint.py …`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
