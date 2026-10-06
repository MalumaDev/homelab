---
id: TASK-52
title: Move Lingui to its native macro transform
status: To Do
assignee: []
created_date: '2026-10-06 11:26'
labels:
  - maintenance
dependencies: []
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lingui 6.9 adds a native macro transform that would replace @rolldown/plugin-babel, but 6.9.0 passes the module ID with its query to the transformer, breaking TanStack Router's split modules (lingui/js-lingui#2702, fixed but not released). Move when a release with the fix is seven days old (docs/plans/s1-walking-skeleton.md, step 11 notes).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 the client builds with macroTransform and the bundle carries message IDs
<!-- AC:END -->
