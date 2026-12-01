---
id: TASK-131
title: Server tests leave their temporary directories behind
status: To Do
assignee: []
created_date: '2026-12-01 10:54'
labels:
  - bug
dependencies: []
ordinal: 304000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found 2026-11-29 (S10 step 1): 10,131 homelab-* directories in the system's TEMP since 2026-11-23 (homelab-host 3,737, homelab-work 1,587, homelab-e2e-work 1,206, homelab-cert 815, homelab-e2e-clone 723, homelab-repos 556), 2.5 GB, which with Docker filled drive C: and failed three gates (SQLITE_FULL). Each test's directory must be removed when it ends, the end-to-end runs' too.
<!-- SECTION:DESCRIPTION:END -->
