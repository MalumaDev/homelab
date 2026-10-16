---
id: TASK-99
title: End-to-end runs fail at random on a 30 s timeout while waiting for an element
status: To Do
assignee: []
created_date: '2026-10-16 15:47'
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
- [ ] #1 The failures are measured over at least 20 full runs, each with its test, browser and waited-for step recorded in this task's notes
- [ ] #2 Their cause is named and fixed, or the owner decides to close the task by its criterion as task-94 and task-96 were
- [ ] #3 make verify passes five runs in a row
<!-- AC:END -->
