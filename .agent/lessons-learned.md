# Lessons learned

Process lessons and loop changes (AGENTS.md §11). Newest last.

## L-001 A piped gate does not stop a commit (2026-10-03)

- **What happened:** `make verify | tail -1 && git commit …` committed with a failing `make verify`
  (task-29, commit `1a237ea`): the pipe's exit code is `tail`'s, not `make`'s.
- **Fix:** commit `802be84`.
- **Rule:** join the gate to the commit directly, `make verify && git commit …`, never through a pipe
  or `;` (AGENTS.md §12.1). Read the gate's output in a separate command if it is long.

## L-002 Check a decision against current sources before proposing it (2026-10-03)

- **What happened:** decision-1 was first proposed from memory and the legacy project. Checked online
  at the owner's request, one argument was wrong (Go has Yjs-compatible ports) and another did not
  decide anything (MCP SDKs exist for many languages); the deciding reason was missing (the editor
  schema on the server). Corrected in commit `a21a9a2`.
- **Rule:** before proposing a decision, search for current alternatives, their maturity and support,
  and cite the sources in the decision (AGENTS.md §11.2).
