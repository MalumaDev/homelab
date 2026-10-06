---
id: TASK-54
title: Review the audit exception for braces
status: To Do
assignee: []
created_date: '2026-10-06 11:26'
labels:
  - maintenance
dependencies: []
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
pnpm-workspace.yaml ignores GHSA-vfj7-8cjw-p6xm (braces <=3.0.3, no fixed release) for development tools only, guarded by make verify's dev-only check (owner, 2026-10-05). Drop it once a fixed release exists.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 the exception is gone, or still justified with a date
<!-- AC:END -->
