---
id: TASK-138
title: 'tar 8 through electron-builder, for the 17 high advisories on tar 7'
status: To Do
assignee: []
created_date: '2026-12-02 08:21'
labels:
  - bug
dependencies: []
ordinal: 311000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
pnpm audit (make deps) fails since 2026-12-01 on 17 high advisories on tar <8 (GHSA-72fp-85cc-g945 and others), reached only through electron-builder and node-gyp in packages/desktop, used when building the desktop installers locally. The fix is tar 8, a major released 2026-11-28. The owner chose to wait (2026-12-02); until it is solved, make check fails at deps and nothing can be committed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 make deps passes with no tar advisory, by electron-builder moving to tar 8 or by a decision of the owner
- [ ] #2 make desktop and make desktop-linux still build, install and start the app
<!-- AC:END -->
