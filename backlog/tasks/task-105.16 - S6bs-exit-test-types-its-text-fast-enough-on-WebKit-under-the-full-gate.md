---
id: TASK-105.16
title: S6b's exit test types its text fast enough on WebKit under the full gate
status: In Progress
assignee: []
created_date: '2026-11-10 07:56'
updated_date: '2026-11-10 07:59'
labels:
  - bug
dependencies: []
parent_task_id: TASK-105
ordinal: 223000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Plan: docs/plans/s6-finding.md, S6b. e2e/s6b-exit.spec.ts types 90 lines one by one; on webkit-desktop it took 49 s to 60 s under load and passed the 90 s test timeout twice inside make check (2026-11-10, step 6's gates), while passing alone (24 s) and in the full e2e suite (49 s). Paste the lines instead, so the test checks the same behaviour (the outline, find and replace) without raising any limit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 e2e/s6b-exit.spec.ts passes on every browser and size inside make check, its limits unchanged
<!-- AC:END -->
