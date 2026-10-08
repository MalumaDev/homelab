---
id: TASK-71
title: >-
  Check on a real Safari that a collection dragged by its grip lands where it is
  dropped
status: To Do
assignee: []
created_date: '2026-10-08 13:30'
labels:
  - bug
dependencies: []
ordinal: 113000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In Playwright's WebKit on Windows, a collection dropped high on another row is placed after it, not before (e2e/s2b.spec.ts, AC-B-22-2): the drag is sent and accepted (204), but the drop position differs from Chromium and Firefox, and the test fails about 2 runs in 30. Whether real Safari (macOS, iOS) behaves so is unknown. The test is skipped on WebKit until checked; the keyboard drag (story) covers WebKit meanwhile. Found in S2b step 5 (task-70.5), owner's choice 2026-10-08.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 On a real Safari (macOS or iOS), a collection dragged by its grip above or below another lands there
- [ ] #2 The WebKit skip in e2e/s2b.spec.ts is removed, or the defect fixed with its test
<!-- AC:END -->
