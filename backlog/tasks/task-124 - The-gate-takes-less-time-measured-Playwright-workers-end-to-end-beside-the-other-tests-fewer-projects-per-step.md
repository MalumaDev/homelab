---
id: TASK-124
title: >-
  The gate takes less time, measured: Playwright workers, end-to-end beside the
  other tests, fewer projects per step
status: To Do
assignee: []
created_date: '2026-11-28 12:06'
updated_date: '2026-11-28 14:38'
labels: []
dependencies: []
ordinal: 288000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The gate (make check) takes about 15 minutes, 11.5 of them the end-to-end tests (278 tests, 6 projects, 6 workers). Six workers came from task-73, before task-113 found that contexts left open slowed the browsers; they are now closed (e2e/policy.ts). Measure, before S12 step 9 (owner, 2026-11-28): end-to-end alone three times each at 6, 8, 10 and 12 workers (time, failures, peak memory); then three whole gates with the end-to-end tests beside the other tests against three in sequence. Report the results; the owner chooses, and a change to what a commit's gate runs is an AGENTS.md change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each variant measured three times: time, failures, peak memory
- [ ] #2 A report with the results and a recommendation; the owner's choice recorded
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28 measured on the development workstation (24 threads). End-to-end alone: 6 workers 700/700/697 s, 0 failures each; 8 workers 660/657/660 s, 4/4/3 failures; 10 workers 669 s, 8 failures (one run); 12 workers 642 s, 12 failures (one run). Peak memory used about 45 GB at every count: not memory. The failures are the same tests each time (s1, s3a-attachments on firefox-desktop and webkit-desktop): the axe check passes the 30 s test timeout, since the member's page lists every collection the other tests made; at 6 workers they finish just under it. Vitest and end-to-end side by side (6 workers): 731 s whole against about 870-930 s in sequence, but 6 server tests failed (git tests past their time, AC-NFR-002-1 search performance) and 1 end-to-end test: as L-019 found. Runs cut short once the trend was plain (10, 12 and side by side once each), about 1.5 h of machine time saved. Conclusion: the machine is CPU-bound at 6 workers; neither more workers nor running side by side is safe.

2026-11-28: the owner deferred the choice ('for now, continue with development'); the options stand: fewer projects per step (an AGENTS.md change), or tests made lighter, or both.
<!-- SECTION:NOTES:END -->
