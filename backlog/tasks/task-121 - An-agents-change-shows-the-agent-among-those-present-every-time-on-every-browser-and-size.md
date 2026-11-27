---
id: TASK-121
title: >-
  An agent's change shows the agent among those present every time, on every
  browser and size
status: To Do
assignee: []
created_date: '2026-11-27 13:54'
labels:
  - bug
dependencies: []
ordinal: 276000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-11-27, in one of five full gates (make check), e2e/s8-exit.spec.ts:238 failed on firefox-360px: the passage the command-line agent replaced arrived in the open document, but 'Also here: <agent> (agent)' was not shown within 5 s, and never during the wait (DOM snapshots in the trace: the change visible, no presence). It passed in the other 29 runs of the test. The server sets the agent's presence on the open document before applying the change and clears it 10 s later (packages/server/src/realtime/realtime.ts, change). The other run on 2026-11-25 that failed outside the three causes of task-117 was also on firefox-360px (e2e/s9b-exit.spec.ts:347). To measure before changing anything: whether the document was open on the server when the change came (or loading, or unloaded), and whether the presence reached the browser's connection.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause measured and shown, and the full gate passing five times in a row with whatever change it leads to, agreed by the owner
<!-- AC:END -->
