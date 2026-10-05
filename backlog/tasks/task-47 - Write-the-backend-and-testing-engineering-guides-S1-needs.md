---
id: TASK-47
title: Write the backend and testing engineering guides S1 needs
status: In Progress
assignee: []
created_date: '2026-10-05 09:56'
updated_date: '2026-10-05 09:58'
labels:
  - docs
dependencies: []
ordinal: 47000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S1 (walking skeleton, docs/plans/implementation-plan.md) is the first slice with code. docs/engineering/ has workflow.md and frontend.md only; how the server is written and how tests are written and run must be set before the S1 plan, from the accepted decisions 9 to 15 and docs/architecture/.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/engineering/backend.md states how the server is structured, validated, stored, audited, configured and logged, linking the decisions it rests on
- [x] #2 docs/engineering/testing.md states the test levels, naming after acceptance criteria, fixtures, and what make verify-fast and make verify run
- [x] #3 docs/engineering/README.md lists both guides
- [x] #4 make verify passes
<!-- AC:END -->
