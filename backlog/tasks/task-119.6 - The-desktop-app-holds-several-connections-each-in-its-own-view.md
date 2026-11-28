---
id: TASK-119.6
title: 'The desktop app holds several connections, each in its own view'
status: In Progress
assignee: []
created_date: '2026-11-27 14:37'
updated_date: '2026-11-28 08:08'
labels: []
dependencies: []
parent_task_id: TASK-119
ordinal: 282000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
See docs/plans/s12-desktop-app.md, step 6.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The connections' criteria pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: done on feature/s12-6-connections. connections.json, a window and persist:<id> partition per server, the Connections menu, the local server's /connections page (client view with stories) driving a preload bridge answered only for its window; removal clears the partition and its folder (then or at the next start). Evidence in docs/plans/s12-desktop-app.md step 6; catalogue version 34.
<!-- SECTION:NOTES:END -->
