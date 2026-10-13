---
id: TASK-86
title: Saved is shown only once the server has stored the change
status: To Do
assignee: []
created_date: '2026-10-13 20:03'
labels:
  - bug
dependencies: []
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
OQ-037, resolved by the owner on 2026-10-13: the document's bar shows Saved as soon as the server has received a change (packages/client/src/shell/collab.ts), while the server stores it up to 2 s later; a crash in between loses a change shown as saved (NFR-030). The server tells the client when it has stored the document (after onStoreDocument in packages/server/src/realtime/realtime.ts), and the bar shows being sent until then. Requirements: FR-C-09, AC-C-09-2, NFR-030.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 AC-C-09-2 passes: a change received but not yet stored is shown as being sent; once stored, as saved
<!-- AC:END -->
