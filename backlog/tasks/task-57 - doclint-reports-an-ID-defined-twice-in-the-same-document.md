---
id: TASK-57
title: doclint reports an ID defined twice in the same document
status: In Progress
assignee: []
created_date: '2026-10-06 15:33'
updated_date: '2026-10-06 15:34'
labels:
  - bug
dependencies: []
ordinal: 75000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
tools/doclint.py check collects defined IDs in a set, so a requirement row written twice (FR-F-11 on 2026-10-06, caught by eye) passes. Rows whose first column names an ID in other documents (for example the criteria table of docs/plans/s1-walking-skeleton.md) are references, so only a second definition in the same document is a problem. Owner asked for the fix on 2026-10-06.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 make docs fails when one document defines the same ID twice, naming the ID and the document
- [x] #2 A test of the check runs in make docs
- [x] #3 Today's documents pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
RED: python -m unittest tools/test_doclint.py -> FAILED (errors=3), doclint.duplicate_definitions missing. GREEN: 3 tests OK; with FR-F-11 written twice, doclint check reports 'id FR-F-11 defined twice in docs/requirements/functional-requirements.md', 1 problem; today's documents 0 problems; make verify passes.
<!-- SECTION:NOTES:END -->
