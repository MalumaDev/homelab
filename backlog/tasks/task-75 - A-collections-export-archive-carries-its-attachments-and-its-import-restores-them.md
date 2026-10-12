---
id: TASK-75
title: >-
  A collection's export archive carries its attachments, and its import restores
  them
status: To Do
assignee: []
created_date: '2026-10-12 13:59'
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
