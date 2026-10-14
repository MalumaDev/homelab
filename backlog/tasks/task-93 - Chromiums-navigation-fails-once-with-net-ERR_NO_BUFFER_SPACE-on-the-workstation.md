---
id: TASK-93
title: >-
  Chromium's navigation fails once with net::ERR_NO_BUFFER_SPACE on the
  workstation
status: To Do
assignee: []
created_date: '2026-10-14 18:23'
labels:
  - bug
dependencies: []
ordinal: 172000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen once, 2026-10-14, in make check after seven full suites that day: s2a.spec.ts 'a personal collection: its owner invites a member' on chromium-360px, page.goto failed with net::ERR_NO_BUFFER_SPACE (Windows WSAENOBUFS). Not the ports: sampled every 5 s during the next run, TIME_WAIT peaked at 3747 of 16384 dynamic ports, and that run passed. If it comes again, measure as lesson L-023 says (Windows' nonpaged pool, sockets per process) before changing anything.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause is found and written here, or the failure is not seen again in 20 full runs
<!-- AC:END -->
