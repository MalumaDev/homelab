---
id: TASK-90
title: SQLite writes stop the server's event loop when the disk is slow
status: To Do
assignee: []
created_date: '2026-10-14 10:15'
labels: []
dependencies: []
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Measured in S3b step 12 (task-89, 2026-10-14): better-sqlite3 is synchronous and synchronous = FULL makes every commit wait for fsync (NFR-030, a change survives a power cut). Under the whole end-to-end suite on the Windows workstation (six browsers, git, builds) a commit took up to 347 ms and the event loop stopped up to 650 ms; acknowledgements to real-time clients wait meanwhile, and a page just opened showed 'Saving…' for over 5 s. The per-message rights check (FR-C-12) costs 0.7 ms and is not the cause. The end-to-end helpers wait 15 s for 'Saved' on opening meanwhile (owner, 2026-10-14). Options to weigh, each a decision: SQLite in a worker thread so that the event loop never waits on the disk; or synchronous = NORMAL in WAL, durable against a crash of the process but able to lose the last transactions on a power cut, against NFR-030's reading. Measure first on the real deployment (Linux), with NFR-003's load test.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The event loop's delay under NFR-003's load is measured on the deployment and written here, and a decision taken on the options
<!-- AC:END -->
