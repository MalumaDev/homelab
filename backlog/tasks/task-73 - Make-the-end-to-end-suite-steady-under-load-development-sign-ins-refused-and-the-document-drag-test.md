---
id: TASK-73
title: >-
  Make the end-to-end suite steady under load: development sign-ins refused and
  the document drag test
status: To Do
assignee: []
created_date: '2026-10-08 17:35'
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
