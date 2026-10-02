# State

Updated 2026-10-02.

## Phase

G0, legacy discovery. All G0 documents exist ([docs/README.md](../docs/README.md)); the gate to
G1 has not been proposed.

## Last iteration

task-6: legacy decisions (LD-001 to LD-017), glossary, assumptions (ASM-001 to ASM-004),
constraints (CON-001 to CON-004), document map. OQ-001 to OQ-004 resolved by the owner; OQ-005
raised.

## Next

1. The owner answers OQ-005 (viewers distinct from editors) and confirms or corrects ASM-001 to
   ASM-004.
2. Propose the G0 to G1 gate (AGENTS.md §5).

## Known gaps

- `make verify`, `make docs` and `tools/doclint.py` do not exist yet: AGENTS.md §7.1 checks are
  run by hand.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
