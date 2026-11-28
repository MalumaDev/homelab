---
id: TASK-119.4
title: >-
  Local mode on the server: one person, no sign-in, a capabilities endpoint,
  what makes no sense alone refused
status: In Progress
assignee: []
created_date: '2026-11-27 14:37'
updated_date: '2026-11-27 21:39'
labels: []
dependencies: []
parent_task_id: TASK-119
ordinal: 280000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
See docs/plans/s12-desktop-app.md, step 4. The capabilities say whether a usable git was found.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Local mode's server criteria pass, with the authorisation matrix
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-27: done on feature/s12-4-local-mode. The window signed in by a per-launch secret (HOMELAB_DESKTOP_SECRET, env and a dateless cookie on persist:local); the one person made at first start (subject desktop, administrators' group); team-only routes 403 not-in-local-mode; GET /api/capabilities {local, git}; git collections 409 git-missing / git-outdated without a usable git; the server starts without git in the desktop app. Evidence in docs/plans/s12-desktop-app.md step 4. Open: the fixed-release list (task-109); hiding in the client (step 5).
<!-- SECTION:NOTES:END -->
