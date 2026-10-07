---
id: TASK-51
title: Remove the release-age exception for source-map-js 1.2.2
status: Done
assignee: []
created_date: '2026-10-06 11:26'
updated_date: '2026-10-07 14:44'
labels:
  - maintenance
dependencies: []
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
pnpm-workspace.yaml names source-map-js@1.2.2 in minimumReleaseAgeExclude (decision-9 point 4, GHSA-68fv-2mgg-jv7q); it is seven days old from 2026-10-07 14:08 UTC and the exception must go then.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 the exception is removed and make verify passes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Removed on 2026-10-07 at 14:44 UTC; pnpm install --frozen-lockfile: lockfile passes supply-chain policies (517 entries); make verify passes.
<!-- SECTION:NOTES:END -->
