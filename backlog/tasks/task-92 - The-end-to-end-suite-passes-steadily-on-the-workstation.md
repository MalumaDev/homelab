---
id: TASK-92
title: The end-to-end suite passes steadily on the workstation
status: To Do
assignee: []
created_date: '2026-10-14 13:00'
labels:
  - bug
dependencies: []
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Under the whole suite (six workers, three browsers, two sizes) tests fail at random, mostly on Firefox desktop: s3a-exit waiting for its page, and once six Firefox tests hung for 15 minutes (2026-10-14, two make check runs of a commit of documents only). Related: task-88 (stories under load), task-90 (SQLite's fsync stopping the server). Until this is done, a commit of documents only is joined to make verify-fast (owner, 2026-10-14, AGENTS.md section 12.1). First measure as lesson L-023 says (the server's event-loop delay, the browser's state at the failure), before changing anything.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 make verify passes five runs in a row with the causes written in the task
<!-- AC:END -->
