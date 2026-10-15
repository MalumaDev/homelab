---
id: TASK-95
title: >-
  An editor is told Read-only while the document opens, for seconds in a git
  collection
status: In Progress
assignee: []
created_date: '2026-10-15 10:19'
updated_date: '2026-10-15 10:45'
labels:
  - bug
dependencies: []
ordinal: 175000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found 2026-10-15 in S4 step 10's exit test. The client's real-time hook starts with readOnly true and learns the truth from the ticket (POST /api/documents/{id}/collab), which the WebSocket asks for once it is open; until then the bar says Read-only and the editor takes no typing. In a database collection that lasts milliseconds; in a git collection the ticket first brings in what changed outside (git commands), for seconds: an editor is told they may not write, and what they type meanwhile is lost. The exit test now waits for Saved. To decide: a status of its own while the document opens (Opening…), and its criterion under FR-C-09 or FR-C-12, before the fix.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 While a document opens, an editor is never told Read-only, and nothing typed is lost
<!-- AC:END -->
