---
id: TASK-63
title: Screen-reader walkthrough of the S2a screens
status: To Do
assignee: []
created_date: '2026-10-08 07:54'
labels: []
dependencies: []
ordinal: 92000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
NFR-020 asks for a keyboard and screen-reader walkthrough at each milestone. S2a step 11 automated the keyboard path in a real browser (e2e/s2a.spec.ts: a reader walks the tree by keyboard) and axe runs on every state; a walkthrough with a screen reader (NVDA on Windows, VoiceOver on macOS) needs a person. Screens: the sidebar trees, the item menu, the title dialog, the collection page with its people, the document page with breadcrumbs and permissions, invitations. See docs/plans/s2a-permissions-tree.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The walkthrough is done with at least one screen reader and its findings are recorded in the S2a plan's evidence or as bug tasks
<!-- AC:END -->
