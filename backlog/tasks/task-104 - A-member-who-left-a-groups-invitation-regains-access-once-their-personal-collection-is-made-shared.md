---
id: TASK-104
title: >-
  A member who left a group's invitation regains access once their personal
  collection is made shared
status: To Do
assignee: []
created_date: '2026-10-22 14:26'
labels: []
dependencies: []
ordinal: 204000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S5b step 8 (packages/server/src/content/sharing-requests.ts, a ponytail note on share): a personal collection's group invitation counts for every member of the group except those who left it (invitation_leaves). Made shared, the invitation becomes the group's role, and a shared collection's permissions hold no per-member exception, so a member who had left reads the collection again. FR-B-21 says each invitation becomes the same role. Either give permissions a per-member exception, or tell the owner before sharing who would regain access, or leave it as it is on the owner's word.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The owner decides which way; the chosen behaviour has a test
<!-- AC:END -->
