---
id: TASK-119.8
title: >-
  The desktop app's installers for Windows and Linux, unsigned, and the download
  page
status: In Progress
assignee: []
created_date: '2026-11-27 14:37'
updated_date: '2026-11-28 11:35'
labels: []
dependencies: []
parent_task_id: TASK-119
ordinal: 284000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
See docs/plans/s12-desktop-app.md, step 8. No signing for now (owner, 2026-11-27).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Installed and started on Windows and in the Linux container
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: done on feature/s12-8-installers. make desktop (Windows NSIS, installed/started/uninstalled by installed.test.ts) and make desktop-linux (AppImage started under Xvfb in the Dockerfile's desktop-linux stage); the README is the download page, installers on the Releases page (owner, 2026-11-28). Fixed: the image's build stage now copies packages/desktop (L-033). Evidence in docs/plans/s12-desktop-app.md step 8.
<!-- SECTION:NOTES:END -->
