---
id: TASK-109
title: The image runs a git fixed against the flaws of 2026-11-10
status: To Do
assignee: []
created_date: '2026-11-11 13:11'
labels:
  - security
dependencies: []
ordinal: 236000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Git 2.56.1 and its backports (2.50.2 to 2.55.1), out on 2026-11-10, fix six flaws (CVE-2026-111760, CVE-2026-113408, CVE-2026-105437, CVE-2026-114466, CVE-2026-114467, CVE-2026-114469). On 2026-11-11 Debian trixie, the image's base (decision-8), lists its git 1:2.47.3-0+deb13u1 as vulnerable, with no fixed package. decision-28 keeps the system off the paths these flaws take; this task takes trixie's fixed git into the image as soon as Debian publishes it, and records it in decision-28's sources. The developer workstation's git (2.52.0) moves to 2.52.1 or later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The image's git is a Debian package listed as fixed for each of the six CVEs
<!-- AC:END -->
