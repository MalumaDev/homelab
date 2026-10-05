---
id: TASK-48.2
title: 'S1 step 2: Repository checks fail on their violation fixtures'
status: In Progress
assignee: []
created_date: '2026-10-05 12:03'
updated_date: '2026-10-05 14:54'
labels:
  - s1
dependencies: []
parent_task_id: TASK-48
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 2 of docs/plans/s1-walking-skeleton.md (S1, the walking skeleton): what it starts from, the criteria it closes and its verification are in the plan's Steps table. Done the TDD way of docs/engineering/workflow.md section 2, on branch feature/s1-2-<slug>.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 the step's starting test was seen failing, its RED recorded in the plan's Evidence
- [x] #2 the criteria the plan names for this step have passing tests named after them
- [x] #3 make verify passes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The unlocalised-text check moved to step 11 (task-48.11) on the owner's word, 2026-10-05: eslint-plugin-lingui brings braces 3.0.3, GHSA-vfj7-8cjw-p6xm, high, no fixed release.
<!-- SECTION:NOTES:END -->
