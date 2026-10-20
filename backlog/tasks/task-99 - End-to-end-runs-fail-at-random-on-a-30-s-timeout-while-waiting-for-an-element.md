---
id: TASK-99
title: End-to-end runs fail at random on a 30 s timeout while waiting for an element
status: Done
assignee: []
created_date: '2026-10-16 15:47'
updated_date: '2026-10-20 13:17'
labels:
  - bug
dependencies: []
ordinal: 189000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-10-16, three make check runs failed once each and passed on the next run with the same code: e2e/s3a-templates.spec.ts on webkit-desktop (30 s timeout), e2e/s3a-document-out.spec.ts AC-B-24-2 on firefox-360px (30 s timeout waiting for the link of a collection just created), and an unrecorded failure before task-97.4's closing commit. None touched the code the change was about. Same pattern as task-94 and task-96 (closed on 2026-10-15 by their criterion). Measure first: run the full end-to-end suite many times, record each failure's test, browser and the step it waited on, and look for what they share (machine load, a list not refreshed after a create, a slow first page) before changing anything. See docs/engineering/testing.md and AGENTS.md section 6.1.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The failures are measured over at least 20 full runs, each with its test, browser and waited-for step recorded in this task's notes
- [ ] #2 Their cause is named and fixed, or the owner decides to close the task by its criterion as task-94 and task-96 were
- [x] #3 make verify passes five runs in a row
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-20, phase 1: the full end-to-end suite alone, 20 runs in a row after one build (6 workers, no retries): 19 passed in 4.8 to 5.3 min, 152 tests each. One failure, run 17, firefox-desktop, e2e/s5a-exit.spec.ts step 'the reader comments on a passage': the reader selected words before the document's text had arrived (the opened() helper waits for Read-only, told as soon as the ticket is known); fixed in the test by waiting for the words first. None of the three failures that opened this task came back on the suite alone; all three were seen inside make check, after build, lint and the unit, browser and story tests. Phase 2: make check five times in a row.

Phase 2: make check five times in a row, with the fix above: 5 passed, 361 to 389 s each, 152 end-to-end tests each, no failure. In all, 25 runs since the fix's cause was found; the three failures that opened the task did not come back, and none of their causes is shown. Left to the owner: close by its criterion, as task-94 and task-96, or keep measuring.

Closed by its criterion by the owner on 2026-10-20 (option 1): the measured cause fixed, the earlier three not reproduced in 25 runs; a failure seen again opens a task of its own with its output kept.
<!-- SECTION:NOTES:END -->
