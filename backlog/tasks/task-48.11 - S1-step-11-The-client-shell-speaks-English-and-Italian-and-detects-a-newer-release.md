---
id: TASK-48.11
title: >-
  S1 step 11: The client shell speaks English and Italian and detects a newer
  release
status: In Progress
assignee: []
created_date: '2026-10-05 12:03'
updated_date: '2026-10-06 09:46'
labels:
  - s1
dependencies: []
parent_task_id: TASK-48
ordinal: 59000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 11 of docs/plans/s1-walking-skeleton.md (S1, the walking skeleton): what it starts from, the criteria it closes and its verification are in the plan's Steps table. Done the TDD way of docs/engineering/workflow.md section 2, on branch feature/s1-11-<slug>.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 the step's starting test was seen failing, its RED recorded in the plan's Evidence
- [x] #2 the criteria the plan names for this step have passing tests named after them
- [x] #3 make verify passes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Also brings the unlocalised-text check of decision-13 point 3, moved from step 2: check first whether braces (GHSA-vfj7-8cjw-p6xm) has a fixed release; otherwise choose between the fallback check of decision-13 and an audit exception, with the owner.
<!-- SECTION:NOTES:END -->
