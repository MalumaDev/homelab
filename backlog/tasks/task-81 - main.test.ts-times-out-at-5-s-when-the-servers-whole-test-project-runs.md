---
id: TASK-81
title: main.test.ts times out at 5 s when the server's whole test project runs
status: To Do
assignee: []
created_date: '2026-10-12 21:23'
labels:
  - bug
dependencies: []
ordinal: 137000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
packages/server/src/main.test.ts starts the server in a child process (spawnSync, its own 10 s limit) and expects it to refuse an incomplete configuration. Alone it takes about 1.1 s; once, inside the server's whole Vitest project (verify-fast, 2026-10-12, decision-24's branch), it passed Vitest's 5 s test time and failed; the next run passed. Find where the time goes (TypeScript stripping of the whole server at start, machine load) and fix it there, without raising the time (workflow.md section 3).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 main.test.ts passes in ten full runs of pnpm run test, its time unchanged
<!-- AC:END -->
