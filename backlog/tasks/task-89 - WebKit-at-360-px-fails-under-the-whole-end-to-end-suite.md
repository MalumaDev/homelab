---
id: TASK-89
title: WebKit at 360 px fails under the whole end-to-end suite
status: Done
assignee: []
created_date: '2026-10-14 08:12'
updated_date: '2026-10-14 10:46'
labels:
  - bug
dependencies: []
ordinal: 157000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S3b step 12 (task-84.12): in two runs of the whole suite (make e2e, six workers) the S3b exit test failed on webkit-360px at its first step, 'Create collection' not found within 90 s, and once also s2b.spec.ts's tag test on webkit-360px; run alone, or with only the webkit-360px project (20 tests), every test passed, many times. The trace held no screenshot and the error context showed another test's page. Same family as task-73 (the suite steady). Next: a trace with screenshots on (use: { screenshot: 'only-on-failure' }) from a full run, before changing anything.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 make e2e passes three runs in a row with the cause written in the task
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Cause found 2026-10-14: the people field at the foot of a long page (an administrator's many collections, a git collection's longer form) at 360 px in WebKit: its list opened below the screen, choosing scrolled the page, WebKit lost the choice. Fixed in access-editor.tsx (the field brought to the middle of the screen on focus); e2e/people-field.spec.ts reproduces it. Firefox's slow 'Saved' under the suite is task-90.

make verify and two make check runs passed in a row on 2026-10-14 (134 end-to-end each).
<!-- SECTION:NOTES:END -->
