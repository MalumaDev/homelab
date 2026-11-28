---
id: TASK-127
title: The desktop installers carry only the server packages the server loads
status: To Do
assignee: []
created_date: '2026-11-28 14:45'
labels: []
dependencies: []
ordinal: 291000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Left open by S12 step 8: pnpm deploy installs the server's production dependencies with the workspace packages' own, about 102 MB unpacked (some only the client uses). Measure what the compiled server loads and leave the rest out, the installers' check still passing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The installers are smaller and installed.test.ts still passes on Windows and Linux
<!-- AC:END -->
