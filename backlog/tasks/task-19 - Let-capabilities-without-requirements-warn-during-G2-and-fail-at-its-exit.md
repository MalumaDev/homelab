---
id: TASK-19
title: Let capabilities without requirements warn during G2 and fail at its exit
status: In Progress
assignee: []
created_date: '2026-10-02 21:16'
updated_date: '2026-10-02 21:17'
labels:
  - tooling
dependencies: []
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Owner choice (option A, 2026-10-02): requirements are written one scope area at a time, so during G2 a capability without an FR or NFR is a warning in make verify; make g2-exit runs the strict check (any gap, or no requirements at all, fails) and closes G2.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 make verify passes while some capabilities have no requirement, and prints them as warnings
- [x] #2 make g2-exit fails when any capability has no requirement or there are no requirements, shown on a deliberate violation
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence 2026-10-02. Deliberate violations: make g2-exit with no requirements exits 2 (trace --check --strict returns 1); in a scratch copy with 1 FR for 27 capabilities, trace --check exits 0 with a warning listing A2..G5, trace --check --strict exits 1. make verify on the repository exits 0.
<!-- SECTION:NOTES:END -->
