---
id: TASK-83
title: >-
  An S2a end-to-end test timed out once on Firefox 360 px while filling Add
  people or groups
status: To Do
assignee: []
created_date: '2026-10-13 10:43'
updated_date: '2026-10-13 11:08'
labels:
  - bug
dependencies: []
ordinal: 139000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In S3a step 11's first make verify (2026-10-13), e2e/s2a.spec.ts 'a personal collection: its owner invites a member, who accepts and later leaves' timed out at 30 s on firefox-360px, waiting to fill the combobox Add people or groups; it passed in the next two full runs and alone. Same run: a goto aborted by Firefox (fixed in s2b.spec.ts by navigating through the breadcrumb). Find where the time went (a trace with --trace on), and fix it there, without raising the time (workflow.md section 3).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The test passes in five full make verify runs in a row on Firefox at both sizes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Also once in S3a step 12's first make verify (2026-10-13): e2e/s2a.spec.ts on chromium-360px, the sign-in's 'Your collections' heading not visible within 5 s in the member fixture; passed in the next full run.
<!-- SECTION:NOTES:END -->
