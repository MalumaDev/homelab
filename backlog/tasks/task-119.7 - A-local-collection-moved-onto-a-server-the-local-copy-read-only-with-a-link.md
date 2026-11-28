---
id: TASK-119.7
title: 'A local collection moved onto a server, the local copy read-only with a link'
status: In Progress
assignee: []
created_date: '2026-11-27 14:37'
updated_date: '2026-11-28 08:36'
labels: []
dependencies: []
parent_task_id: TASK-119
ordinal: 283000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
See docs/plans/s12-desktop-app.md, step 7. Through the collection archive; history, comments and audit stay behind in a first version (owner, 2026-11-26).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The move's criteria pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: done on feature/s12-7-move. Archive carries attachments (task-75); PUT /api/collections/{id}/moved in local mode (migration 0049); the connections page moves a collection through the app's bridge (targets, move). Evidence in docs/plans/s12-desktop-app.md step 7.
<!-- SECTION:NOTES:END -->
