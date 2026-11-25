---
id: TASK-117
title: The full gate passes without failures that come and go
status: To Do
assignee: []
created_date: '2026-11-25 10:12'
labels:
  - bug
dependencies: []
ordinal: 261000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On 2026-11-25 the full gate (make check) failed three times in a row on a commit of documents only, each time on a different test that passes alone: (1) packages/server/src/access/invitations.test.ts AC-A-19-1 timed out after an unhandled 'listen EADDRINUSE 127.0.0.1:<port>' (a local port taken during the run); (2) e2e/s3b-exit.spec.ts:85 on firefox-desktop, the notice 'also changed outside homelab' not visible within 5 s after 'Check for updates now' (seen before, now and then); (3) packages/server/src/git/ssh-docker.test.ts AC-G-05-1, the 'docker build' of the test SSH server failing within the run, while it builds alone. To measure each before changing anything: which test or server takes the port in (1), whether the check in (2) arrives later than 5 s or not at all, and what docker build printed in (3).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Each of the three causes measured and shown, and the full gate passing five times in a row with whatever change it leads to, agreed by the owner
<!-- AC:END -->
