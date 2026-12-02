---
id: TASK-139
title: >-
  The backup test verifies its bundle from inside a repository, as Debian's git
  needs
status: Done
assignee: []
created_date: '2026-12-02 10:23'
updated_date: '2026-12-02 10:23'
labels:
  - bug
dependencies: []
ordinal: 312000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
make linux-tests (2026-12-02, S10 step 9) failed on backup.test.ts: Debian's git 2.47 in the image refuses 'git bundle verify' outside a repository ('need a repository to verify a bundle'); git 2.52 on Windows does not. The product never verifies a bundle (restore clones it). The test now verifies from an empty temporary repository.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 make linux-tests passes, backup.test.ts included
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
RED: make linux-tests, 1 failed (backup.test.ts:73, git bundle verify: need a repository). GREEN: make linux-tests, 474 passed, 1 skipped. Also make e2e-image: 254 passed, 28 skipped (2026-12-02).
<!-- SECTION:NOTES:END -->
