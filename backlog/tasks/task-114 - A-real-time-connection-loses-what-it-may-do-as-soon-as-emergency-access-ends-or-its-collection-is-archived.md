---
id: TASK-114
title: >-
  A real-time connection loses what it may do as soon as emergency access ends
  or its collection is archived
status: To Do
assignee: []
created_date: '2026-11-24 22:50'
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
- [ ] #1 An editor's open connection to a document of a personal collection stops changing it as soon as an administrator archives the collection
- [ ] #2 An administrator's open connection through emergency access closes as soon as the access ends
<!-- AC:END -->
