---
id: TASK-113
title: WebKit desktop stalls under the full end-to-end gate on Windows
status: To Do
assignee: []
created_date: '2026-11-23 15:37'
updated_date: '2026-11-23 15:53'
labels:
  - bug
dependencies: []
ordinal: 240000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-11-23 the full gate failed again and again on webkit-desktop only, near the end of the run, with a page that stops answering: a click on an element visible, enabled and stable that never returns (task-110's pick by @; the account menu of S6b's AC-F-10-1), axe's evaluate or newPage never returning (S3a's and S6b's exits). Each test passes alone. The tests numbered about 160 to 180 of a run are WebKit desktop's, run six at once by the six workers. To measure before any change to the gate: whether six WebKit desktop browsers at once stall where fewer do not, and whether the trace or Playwright 1.64 on Windows plays a part.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause measured and shown, and the full gate passing five times in a row with whatever change it leads to, agreed by the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Measured 2026-11-23, WebKit desktop alone: with 6 workers 0 failed in 179 s, with 3 workers 5 failed in 292 s. Per worker (JSON reporter) each test took longer than the one before (worker 0: 2.9, 3.5, 6.4 ... 13.5, 41, 70, then 90 s and out), and a new worker began fast again: the browser of a worker slowed with every test. Cause: eleven test files open a browser context per member and never close it; each left open kept its pages editing in real time. Fixed where every context passes, the watch fixture of e2e/policy.ts, which now closes after the test each context it watched. Then 3 workers: 0 failed, every worker's times flat (worker 0: 3.1 ... 24.4, 6.2, 7.9, 4.7, 15.4).
<!-- SECTION:NOTES:END -->
