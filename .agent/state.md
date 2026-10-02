# State

Updated 2026-10-02.

## Phase

G0, legacy discovery. All G0 documents exist ([docs/README.md](../docs/README.md)); the gate to
G1 has not been proposed.

## Last iteration

task-11: ASM-001 and ASM-002 confirmed, ASM-003 corrected, ASM-004 withdrawn; CON-006 (any standard
OIDC provider), CON-007 (multilingual), OQ-007 and OQ-008 raised; `docs/engineering/frontend.md` started, then filled with the
stack-neutral practices of another project's guide (task-12); the owner set WCAG 2.2 AA, a
self-contained client, and the component catalogue for later (task-13); OQ-008 resolved: Italian and
English, English by default, interface only (task-14); OQ-007 resolved: scalable, 20 people and 5
at once today, agents edit too (CON-008, task-15); OQ-009 resolved: an agent's edit is
shown as the agent's, linked to its user (CON-009, task-16). G0 to G1 gate proposed.
Earlier iterations: tasks 1 to 10 (`backlog task list --plain`).

## Next

1. Discuss `docs/engineering/frontend.md` §7 with the owner.
2. The owner decides the G0 to G1 gate (proposed 2026-10-02).

## Known gaps

- `make` is not installed on the owner's machine: the checks run as `python tools/doclint.py …`.
- `.agent/decisions-pending.md` and `.agent/lessons-learned.md` do not exist yet.
