# State

Updated 2026-10-03.

## Phase

G3, architecture baseline: the owner approved the G2 to G3 gate on 2026-10-03. The G2 requirements
are approved (94 FR, 19 NFR, 23 UC, 146 AC; `make g2-exit` passes).

## Last iteration

task-29: G3 opened; the eight G3 decisions listed in order in `.agent/decisions-pending.md`;
decision-1 (TypeScript on Node.js) proposed. Earlier iterations: `backlog task list --plain`.

## Next

1. The owner accepts or rejects decision-3 (git CLI; one embedded SQLite database for everything
   else); FR-B-02 is reworded: git content readable without the system or a database.
2. Then decision 4, the search library.
3. `docs/engineering/frontend.md` §7, still open, is settled with decision 6.

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
