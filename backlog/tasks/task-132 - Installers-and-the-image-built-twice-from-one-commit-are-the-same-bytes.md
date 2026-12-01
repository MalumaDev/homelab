---
id: TASK-132
title: Installers and the image built twice from one commit are the same bytes
status: To Do
assignee: []
created_date: '2026-12-01 12:28'
labels: []
dependencies: []
ordinal: 305000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S10 step 4 (docs/plans/s10-first-release.md): make release built twice from the same commit gives the same deployment archive and notes, but a different Windows installer, AppImage and image id: each records its build time (NSIS, squashfs, the image's created time). SOURCE_DATE_EPOCH with BuildKit's rewrite-timestamp, and electron-builder's own options, may make them reproducible; until then SHA256SUMS records what was built and published.
<!-- SECTION:DESCRIPTION:END -->
