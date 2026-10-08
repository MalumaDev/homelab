---
id: TASK-67
title: Share the design-check hook settings in the repository
status: Done
assignee: []
created_date: '2026-10-08 08:44'
updated_date: '2026-10-08 08:44'
labels: []
dependencies: []
ordinal: 96000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Impeccable's design detector hook is enabled in .impeccable/config.json; committing it gives every clone and agent the same check and the same approved exceptions. The per-machine consent file .impeccable/config.local.json stays out of git. Owner's request, 2026-10-08.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 .impeccable/config.json is committed
- [ ] #2 .impeccable/config.local.json is ignored by git
- [ ] #3 make verify-fast passes
<!-- AC:END -->
