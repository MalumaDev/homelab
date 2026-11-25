---
id: TASK-114
title: >-
  A real-time connection loses what it may do as soon as emergency access ends
  or its collection is archived
status: In Progress
assignee: []
created_date: '2026-11-24 22:50'
updated_date: '2026-11-25 08:08'
labels: []
dependencies: []
ordinal: 250000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S9b (docs/plans/s9-git-administration.md, steps 6 to 8, Evidence). A document's real-time connection keeps the rights it was opened with until it closes: an administrator whose emergency access ends keeps reading a document left open, and an editor whose personal collection is archived keeps editing a document left open, until either reconnects. Expected: once emergency access ends or the collection is archived, open connections to its documents are closed or made read-only at once (FR-A-20, FR-B-17).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An editor's open connection to a document of a personal collection stops changing it as soon as an administrator archives the collection
- [x] #2 An administrator's open connection through emergency access closes as soon as the access ends
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
RED 2026-11-25: src/realtime/rights-change.test.ts, 3 of 3 failed with 'not within 3 seconds': an administrator's connection still open after emergency access ended and after its time ran out (AC-A-20-3); an owner's connection not told read-only after archiving, and a former owner's still open after giving away (AC-B-17-3). Cause: a connection kept the member as at its ticket, emergency access included, and was checked again only when it sent a change; a read-only one never. GREEN: every open connection checked again at each store interval (HOMELAB_COLLAB_DEBOUNCE_MS), emergency access read afresh (identity.ts emergencyOf): told read-only when the edit right is gone, and closed after it when the read right is gone, so the client stops taking typing (the client's existing read-only handling). FR-A-20, FR-B-17, AC-A-20-3, AC-B-17-3 and interfaces.md updated. 3 of 3 passed; realtime, admin and identity 69 of 69.
<!-- SECTION:NOTES:END -->
