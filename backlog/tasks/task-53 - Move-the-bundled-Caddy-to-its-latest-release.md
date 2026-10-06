---
id: TASK-53
title: Move the bundled Caddy to its latest release
status: To Do
assignee: []
created_date: '2026-10-06 11:26'
labels:
  - maintenance
dependencies: []
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
deploy/compose.yaml and e2e/image/compose.yaml pin caddy 2.11.4-alpine by digest because 2.11.6 and 2.11.7 were younger than seven days on 2026-10-06 (decision-9). Move to the latest release once seven days old; 2.11.6 changes some defaults for security hardening, so read its breaking changes first.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 both compose files pin the new digest and make e2e-image passes
<!-- AC:END -->
