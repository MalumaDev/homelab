---
id: TASK-78
title: Move @fastify/helmet to 13.1.2 once it is seven days old (2026-10-15)
status: To Do
assignee: []
created_date: '2026-10-12 14:20'
labels: []
dependencies: []
ordinal: 134000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
decision-22 named @fastify/helmet 13.1.2; it was published 2026-10-08, under the 7-day minimumReleaseAge of decision-9, so S3a step 7 installed 13.1.1. From 2026-10-15, update the pin to 13.1.2 with pnpm (never by editing the lockfile) and run make verify.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 packages/server/package.json pins @fastify/helmet 13.1.2 and make verify passes
<!-- AC:END -->
