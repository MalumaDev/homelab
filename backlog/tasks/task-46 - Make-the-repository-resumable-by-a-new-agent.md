---
id: TASK-46
title: Make the repository resumable by a new agent
status: In Progress
assignee: []
created_date: '2026-10-05 09:27'
updated_date: '2026-10-05 09:28'
labels:
  - process
dependencies: []
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A cold-start test (an agent with no context, read-only) found gaps (2026-10-05): .agent/state.md stale; who merges into main contradicts practice; the decision lifecycle not written down; the version guard of decision-15 without a requirement; the implementation plan still Draft; frontend.md §8 mixing decided and open items; branch areas used but not listed. The owner approved all fixes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 .agent/state.md describes the current branch, task and next step
- [x] #2 AGENTS.md §13 and workflow.md say when the agent may merge into main
- [x] #3 AGENTS.md §11.2 describes the decision lifecycle as practised
- [x] #4 NFR-044 covers the version guard, with an acceptance criterion
- [x] #5 make verify passes
<!-- AC:END -->
