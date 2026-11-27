---
id: TASK-75
title: >-
  A collection's export archive carries its attachments, and its import restores
  them
status: To Do
assignee: []
created_date: '2026-10-12 13:59'
updated_date: '2026-11-27 15:37'
labels: []
dependencies: []
ordinal: 131000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S3a step 7 (docs/plans/s3a-editor-realtime.md) adds attachments (FR-C-10, decision-22) but leaves them out of the export archive of FR-B-13 (decision-19): an exported document refers to attachments by identifier (attachment:<id>) that another instance does not hold. Needed: the archive holds each attachment a document refers to, and an import stores them and keeps the references working.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An exported collection whose documents hold images and files imports into another instance with every image shown and every file downloadable
- [ ] #2 Attachments no document of the collection refers to are left out
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-27: done within S12 step 7 (task-119.7): moving a local collection onto a server carries its attachments, owner, 2026-11-27 (FR-G-27).
<!-- SECTION:NOTES:END -->
