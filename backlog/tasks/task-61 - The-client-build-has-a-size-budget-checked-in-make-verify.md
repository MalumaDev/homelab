---
id: TASK-61
title: 'The client build has a size budget, checked in make verify'
status: To Do
assignee: []
created_date: '2026-10-07 15:13'
labels: []
dependencies: []
ordinal: 90000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
docs/engineering/frontend.md section 5 asks for a size budget for the production build, but no number and no check exist. On 2026-10-07 (S2a step 2, after Tailwind, Lucide and the account menu) the main bundle is 401.97 kB, 127.34 kB gzipped. Propose a budget to the owner, then add the check to make verify.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The owner agrees a budget
- [ ] #2 make verify fails when the gzipped main bundle exceeds it
<!-- AC:END -->
