---
id: TASK-111
title: >-
  S3a's exit hangs on WebKit desktop after a collection administrator takes the
  writer's edit right
status: In Progress
assignee: []
created_date: '2026-11-23 12:10'
updated_date: '2026-11-23 12:30'
labels:
  - bug
dependencies: []
ordinal: 238000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
e2e/s3a-exit.spec.ts:71, step 'a collection administrator takes the writer's edit right while she types', webkit-desktop only, under the full gate. It passes in 41 s to 51 s, or hangs until the 90 s timeout: twice on 2026-11-23 (the first gate of task-110: the Permissions dialog still open after Save, line 160; the third gate of S9a step 3: axe's browserContext.newPage never returning, line 167), on branches whose changes do not touch it. A hang rather than a slow run: no run between 51 s and 90 s. To find first: whether the server answers the permission change (PUT) late or the page stops answering.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause found and fixed, or shown to be outside the system with evidence
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Not a hang: the failing run's trace (third gate of S9a step 3) shows every action of WebKit desktop uniformly slow (each click about 1.3 s): the test reached its last steps at 88.7 s and ran out of its 90 s. Alone, the exit took 27 s to 32 s on WebKit desktop (6 runs, with and without the trace, which costs about 15%); in the full gate 41 s to 51 s, at times more than 90 s. Split in two tests in series, as S6b's exit (owner, 2026-11-23): 17.6 s and 15.6 s alone on WebKit desktop, 12 of 12 passed on every project. The first test signs Bruno in once, so that the people field offers him.
<!-- SECTION:NOTES:END -->
