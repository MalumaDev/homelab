# State

Updated 2026-10-03.

## Phase

G3, architecture baseline: the owner approved the G2 to G3 gate on 2026-10-03. The G2 requirements
are approved (94 FR, 19 NFR, 23 UC, 146 AC; `make g2-exit` passes).

## Last iteration

task-29: G3 opened; the eight G3 decisions listed in order in `.agent/decisions-pending.md`;
decision-1 (TypeScript on Node.js) proposed. Earlier iterations: `backlog task list --plain`.

## Next

1. The owner accepts or rejects decision-2 (Yjs, Hocuspocus, y-indexeddb) and the change it asks to
   FR-C-06 and FR-C-08 (a CRDT merges, it does not raise conflicts).
   decision-1 (TypeScript on Node.js) is accepted; AGENTS.md §11.2 now allows filling proposed
   decisions by hand.
3. `docs/engineering/frontend.md` §7, still open, is settled with decision 6.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
