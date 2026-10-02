---
id: TASK-7
title: Run the documentation checks with make
status: In Progress
assignee: []
created_date: '2026-10-02 14:43'
updated_date: '2026-10-02 14:44'
labels:
  - tooling
dependencies: []
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Makefile and tools/doclint.py were imported from another project (owner, 2026-10-02). Keep only the documentation targets (help, verify-fast, verify, check, docs, docs-legacy) and adapt doclint.py to this repository: decision-<n> IDs from backlog/decisions instead of ADR-####, no traceability before docs/requirements exists, no references to the other project.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Makefile has only targets that run something that exists in this repository
- [ ] #2 tools/doclint.py check and check --legacy report only real problems of this repository
- [x] #3 tools/doclint.py trace --check passes while docs/requirements/scope.md does not exist
<!-- AC:END -->
