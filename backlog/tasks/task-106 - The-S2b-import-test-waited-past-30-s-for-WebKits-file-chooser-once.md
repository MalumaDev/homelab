---
id: TASK-106
title: 'The S2b import test waited past 30 s for WebKit''s file chooser, once'
status: In Progress
assignee: []
created_date: '2026-11-06 16:28'
updated_date: '2026-11-08 20:42'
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
- [x] #1 The cause is found and fixed, or the test passes in 20 full runs in a row
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-08: measured on WebKit, AC-B-14-1 alone: 2 failures in 30. The trace shows the click on 'Import an archive' done and no file chooser. Cause: the collection page drew its documents as soon as they arrived and the collection's description, from its own request, later above them, pushing down the import button below; a press begun on it ended elsewhere, so React Aria's FileTrigger never opened the chooser. Fix: the documents are drawn once the description is known too (no shift). After: 90 runs in 90 (p about 0.0015 at the earlier rate). Seen twice more while closing S6a, on webkit-360px and webkit-desktop.
<!-- SECTION:NOTES:END -->
