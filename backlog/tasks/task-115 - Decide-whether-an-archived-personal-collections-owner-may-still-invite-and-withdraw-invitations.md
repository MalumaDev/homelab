---
id: TASK-115
title: >-
  Decide whether an archived personal collection's owner may still invite and
  withdraw invitations
status: In Progress
assignee: []
created_date: '2026-11-24 22:50'
updated_date: '2026-11-25 08:08'
labels: []
dependencies: []
ordinal: 251000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S9b step 8 (docs/plans/s9-git-administration.md, Evidence). FR-B-17's archiving makes a personal collection read-only for everyone, out of every sidebar, its links stopped; its owner can still invite members and withdraw invitations, archiving freezing its content, not who reads it. The owner decides whether that stays so or invitations are refused while it is archived; FR-B-17 then says which.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decided by the owner 2026-11-25: invitations are refused while a personal collection is archived, and withdrawing one too. The server already refused both (403: archiving takes the administer right away, rights.ts); FR-B-17 now says so and AC-B-17-3's test holds it (src/realtime/rights-change.test.ts).
<!-- SECTION:NOTES:END -->
