---
id: TASK-73
title: >-
  Make the end-to-end suite steady under load: development sign-ins refused and
  the document drag test
status: To Do
assignee: []
created_date: '2026-10-08 17:35'
updated_date: '2026-10-12 08:16'
labels:
  - bug
dependencies: []
ordinal: 115000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In S2b step 10, the full Playwright run failed 2 times in 4 on AC-B-23-1 (e2e/s2b.spec.ts), once at sign-in (the development identity provider refused a GET of an interaction without its cookie, leaving an empty page) and once 2 seconds into the test; alone it passes 16 times in 16. The refused interactions also show in runs that pass, coming from no page Playwright sees (S2b step 7). Every test signs in with one of five shared synthetic accounts in parallel. Find the cause (a prefetched or repeated interaction request, shared accounts, load) and fix it, without weakening the tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The full end-to-end run passes 5 times in 5
- [ ] #2 The cause of the refused development sign-ins is known and recorded
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-08, S2b step 11: the full end-to-end run failed once on s1.spec.ts at firefox-360px (the 'Your collections' heading rendered after the 5 s timeout under load); alone it passed 20 of 20, and the next full run passed (68 passed, 4 skipped).

2026-10-08, S2b step 12: a full run failed once on AC-B-23-1 at firefox-360px (page.goto: NS_ERROR_FAILURE under load); the next full run passed (74 passed, 4 skipped).

2026-10-08, S3a step 2: a full run timed out once on packages/server/src/main.test.ts (it spawns the server, 8.1 s against vitest's 5 s under load); alone it passed, and the next full run passed (328 tests).

2026-10-12, S3a step 3: a full run timed out once on s2a.spec.ts at webkit-desktop (the four-browser test past its 90 s); the next full run passed (80 passed, 4 skipped). Note: --repeat-each makes the S2a test reuse collection names (Date.now()), so it fails in repeats on main too; not a regression.
<!-- SECTION:NOTES:END -->
