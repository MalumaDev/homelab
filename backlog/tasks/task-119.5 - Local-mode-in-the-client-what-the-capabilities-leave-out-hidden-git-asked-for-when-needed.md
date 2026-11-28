---
id: TASK-119.5
title: >-
  Local mode in the client: what the capabilities leave out hidden, git asked
  for when needed
status: In Progress
assignee: []
created_date: '2026-11-27 14:37'
updated_date: '2026-11-28 07:38'
labels: []
dependencies: []
parent_task_id: TASK-119
ordinal: 281000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
See docs/plans/s12-desktop-app.md, step 5.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Local mode's interface criteria pass as stories with axe; the catalogue republished
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: done on feature/s12-5-local-client. useLocal/useTeam from GET /api/capabilities hide what local mode refuses; the new collection dialog offers no kind or roles alone and says when git is missing or too old (git-scm.com); the tokens page says agents reach it only while the app is open. Evidence in docs/plans/s12-desktop-app.md step 5; catalogue version 33. Seen: task-123 (the dialog's unstyled field, on main too).
<!-- SECTION:NOTES:END -->
