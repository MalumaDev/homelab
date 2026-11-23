---
id: TASK-112
title: >-
  S6a's exit: a document typed in and left at once is not found by search within
  10 s on Firefox desktop under the full gate
status: In Progress
assignee: []
created_date: '2026-11-23 15:11'
updated_date: '2026-11-23 15:25'
labels:
  - bug
dependencies: []
ordinal: 239000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
e2e/s6a-exit.spec.ts:60-67 (AC-F-05-1), firefox-desktop (once webkit-desktop too), under the full gate only: three times on 2026-11-23 (the second gate of S9a step 3, the gates of task-81 on fix/task-81-main-test, the last with Docker's other containers stopped); alone, 6 of 6 pass in about 18 s. The trace of the last failure: the text typed at 169.6 s, the search asked from 173.5 s every 2 s until 185 s, each answer 200 and empty. The test's wait for 'Saved' right after typing may read the label left from before the typing; the page then leaves the editor within about 2 s. To find first: whether the text typed was stored at all (a defect: an edit lost when its page is left at once) or stored and indexed late (the indexer behind under the suite's load).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause found and fixed, shown by a test that fails without the fix
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Cause found 2026-11-23, in the test: with the indexer's times logged and the full suite run, the document was stored at 15:16:43.8 and indexed at 15:16:44.3 (with its text), and every search page of the trace showed it as its one result, its words marked. Each attempt of the test gave the page 1 s to show it, then navigated again; under the whole suite the page took about 1.1 s, so every attempt began again and none saw it within 10 s. Each attempt now gives the answer 3 s, the 10 s of AC-F-05-1 unchanged. Not a lost edit, not a late index; the identities of the pages checked (Ada's page was Ada's).
<!-- SECTION:NOTES:END -->
