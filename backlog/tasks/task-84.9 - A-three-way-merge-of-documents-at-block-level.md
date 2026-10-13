---
id: TASK-84.9
title: A three-way merge of documents at block level
status: In Progress
assignee: []
created_date: '2026-10-13 14:39'
updated_date: '2026-10-13 20:20'
labels: []
dependencies: []
parent_task_id: TASK-84
ordinal: 149000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 9: a pure function merging the last commit, a change from outside and the live document, overlaps kept and reported, applied as one Yjs change. Plan: docs/plans/s3b-git-collections.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The merge's cases pass, overlaps included
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done on feature/s3b-9-merge: mergeDocuments and applyMerged in packages/editor-schema/src/merge.ts. Deviation from decision-25 point 10 recorded in the plan's Evidence (words in the full profile's markdown).
<!-- SECTION:NOTES:END -->
