---
id: TASK-130
title: >-
  Real-time tickets limited per member rather than per address, so a team behind
  one address is not held back
status: To Do
assignee: []
created_date: '2026-11-28 18:59'
labels:
  - bug
dependencies: []
ordinal: 303000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S10 step 1 (docs/plans/s10-first-release.md): POST /api/documents/{id}/collab is limited to HOMELAB_COLLAB_RATE (120) a minute per client address. People behind one address (an office's NAT, or a reverse proxy not listed in HOMELAB_TRUSTED_PROXIES) share it: 25 people at once (five times the reference load, NFR-004) opening five documents a minute each would be refused. The measure lifts the limit. For the owner to decide whether the key should be the member.
<!-- SECTION:DESCRIPTION:END -->
