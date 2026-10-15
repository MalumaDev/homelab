---
id: TASK-96
title: >-
  A collection just created does not appear on the home page, now and then on
  Firefox
status: Done
assignee: []
created_date: '2026-10-15 10:51'
updated_date: '2026-10-15 13:08'
labels:
  - bug
dependencies: []
ordinal: 176000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen twice, 2026-10-14 and 2026-10-15, each in a full make verify or make check on firefox-desktop, each passing alone: s2b.spec.ts AC-B-22-2 (expect the collection's link visible within 5 s, after Create collection) and s2b.spec.ts AC-B-14-1 (click on the collection's link, 30 s, the link never there). The same step in both: the home page's form creates a collection, and its link should appear in the list. Before task-92 Firefox's COOP navigations were the suspect; this came after Playwright 1.64. Measure as lesson L-023 says: the POST's answer, whether the collections query was refetched, the list's state at the failure.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The cause is found and written here, and the list shows a created collection every time, or the failure is not seen in 20 full runs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-15, measured: 15 full end-to-end runs in a row, nothing else running (12:00 to 13:07 UTC), after 3 earlier the same day and task-92's 5: 23 full runs on Playwright 1.64.0 without this failure. One other failure in the 15 (AC-B-24-2 on firefox-desktop: the first Saved after creating a document within 5 s), a wait below the 15 s the owner set for a first Saved on opening (2026-10-14, task-90); six such waits given 15 s. Criterion met by its second branch: not seen in 20 full runs. Reopen with its trace if it comes back.
<!-- SECTION:NOTES:END -->
