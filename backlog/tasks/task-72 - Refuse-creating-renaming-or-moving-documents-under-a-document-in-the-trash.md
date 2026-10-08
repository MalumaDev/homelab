---
id: TASK-72
title: 'Refuse creating, renaming or moving documents under a document in the trash'
status: To Do
assignee: []
created_date: '2026-10-08 13:47'
labels:
  - bug
dependencies: []
ordinal: 114000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A document in the trash is hidden everywhere until restored (FR-B-07), but the API still accepts creating a child under it, renaming it, or moving a document into it, which would hide new work in the trash. The screens never offer these, but the API should refuse them (409). Found in S2b step 6 (task-70.6).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Creating under, renaming, or moving into a document in the trash, itself or under a trashed one, is refused with 409, with a test
<!-- AC:END -->
