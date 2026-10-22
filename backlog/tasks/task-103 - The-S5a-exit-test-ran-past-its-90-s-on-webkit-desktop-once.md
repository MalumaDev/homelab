---
id: TASK-103
title: The S5a exit test ran past its 90 s on webkit-desktop once
status: Done
assignee: []
created_date: '2026-10-22 06:45'
updated_date: '2026-10-22 15:01'
labels:
  - bug
dependencies: []
ordinal: 203000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-10-21, before S5b step 6 was merged, make check failed once: e2e/s5a-exit.spec.ts on webkit-desktop ran past its 90 s (it.slow), the whole test taking 1.5 min; the page left was the writer's home after leaving the document, so the time ran out around the reader's wait for her notifications (a toPass of up to 20 s after the version is recorded). The next make check, with the same code, passed. The change being merged touched only who is told of an access request. As task-99 closed (owner, 2026-10-20), a failure seen again opens its own task with its output: the run's log was kept at the time; the trace was test-results/s5a-exit-AC-E-01-1-AC-E-02-a3c25-ng-together-on-one-document-webkit-desktop/trace.zip, overwritten by later runs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 If it is seen again, its trace is kept and the step that took the time is named in this task
- [x] #2 Its cause is fixed, or the owner closes this task by its criterion
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-22, seen again on webkit-desktop (make check before S5b step 10's commit), its trace kept: no step stuck. Sign-ins 10 s; steps 9.5, 12.1, 18.4, 13.0, 8.6, 5.5, 5.3 and 7.1 s, the last ended by the 90 s limit (it.slow) mid-step. The test is at its limit under the whole suite on WebKit; the cause is its length (8 steps, three browsers), not a wait that hangs. Proposed to the owner: its own limit of 180 s (it.setTimeout), or split it in two tests.

Closed 2026-10-22: the S5a exit given 180 s (it.setTimeout), the owner's option 1, its measurement above.
<!-- SECTION:NOTES:END -->
