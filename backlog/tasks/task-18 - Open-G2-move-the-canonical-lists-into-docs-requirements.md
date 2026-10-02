---
id: TASK-18
title: 'Open G2: move the canonical lists into docs/requirements'
status: In Progress
assignee: []
created_date: '2026-10-02 21:13'
updated_date: '2026-10-02 21:13'
labels:
  - requirements
dependencies: []
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner approved the G1 to G2 gate on 2026-10-02. Move assumptions and constraints to docs/requirements/ (AGENTS.md §10), start docs/requirements/open-questions.md as the canonical list and freeze the discovery one, record the phase, and record the owner's rule that the agent deletes a branch once it is merged.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 assumptions.md and constraints.md live in docs/requirements/ and every link to them resolves
- [x] #2 docs/requirements/open-questions.md exists; docs/discovery/open-questions.md is marked Frozen
- [x] #3 workflow.md says the agent deletes a merged branch with git branch -d
- [x] #4 .agent/state.md says G2
<!-- AC:END -->
