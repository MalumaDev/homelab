---
id: TASK-106
title: 'The S2b import test waited past 30 s for WebKit''s file chooser, once'
status: To Do
assignee: []
created_date: '2026-11-06 16:28'
labels:
  - bug
dependencies: []
ordinal: 214000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen 2026-11-06 on feature/s6a-1-requirements (a documents-only change): e2e/s2b.spec.ts:295, AC-B-14-1 on webkit-desktop, page.waitForEvent('filechooser') timed out after clicking 'Import an archive'. The next full run passed (176 passed). Like task-93 and task-98: measured before it is fixed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause is found and fixed, or the test passes in 20 full runs in a row
<!-- AC:END -->
