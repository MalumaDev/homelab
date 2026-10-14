---
id: TASK-85
title: The server finishes storing open documents and git commits before it stops
status: In Progress
assignee: []
created_date: '2026-10-13 19:06'
updated_date: '2026-10-14 11:22'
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
- [x] #1 AC-NFR-030-2 passes: a test stops the server (SIGTERM) while members have unstored changes in a database and a git collection, and after a restart finds every change, version and commit
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done on feature/task-85-orderly-stop: realtime's onClose closes the connections and waits for every document to be stored, versioned and unloaded, then the git queue drains; main.ts stops on SIGTERM and SIGINT within 9 s. RED: shutdown.test.ts found the body empty after server.close() (the stores ran later, on a closed database). GREEN: stored, versioned and committed. The signal wiring in main.ts is not exercised on Windows (SIGTERM ends a process there without a handler); it runs in the container (task-70.15).
<!-- SECTION:NOTES:END -->
