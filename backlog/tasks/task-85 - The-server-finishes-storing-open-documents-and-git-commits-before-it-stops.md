---
id: TASK-85
title: The server finishes storing open documents and git commits before it stops
status: To Do
assignee: []
created_date: '2026-10-13 19:06'
updated_date: '2026-10-13 19:21'
labels:
  - bug
dependencies: []
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found while investigating a test message in S3b step 8 (task-84.8). packages/server/src/main.ts handles no stop signal, so a container stop (SIGTERM) ends the process at once; and the realtime onClose hook calls Hocuspocus's flushPendingStores(), which starts the pending stores without waiting for them. Lost on a stop: changes typed in the last debounce window (HOMELAB_COLLAB_DEBOUNCE_MS, 2 s by default) when no client reconnects to send them again, the version recorded when the last participant leaves, and git commits still queued (decision-25 point 3). Connected clients send their changes again on reconnect, so the loss needs a stop in that window and no reconnect. See docs/architecture (deployment, decision-8) and realtime.ts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 AC-NFR-030-2 passes: a test stops the server (SIGTERM) while members have unstored changes in a database and a git collection, and after a restart finds every change, version and commit
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Requirement: AC-NFR-030-2 (NFR-030), approved by the owner on 2026-10-13. AC-NFR-030-1 (a killed process) stays in S7.
<!-- SECTION:NOTES:END -->
