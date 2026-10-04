---
id: TASK-43
title: 'Propose lint, formatting, type checking and import boundaries (decision 13)'
status: In Progress
assignee: []
created_date: '2026-10-04 08:38'
updated_date: '2026-10-04 08:39'
labels:
  - architecture
dependencies: []
ordinal: 43000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
G4 small decision 13 (.agent/decisions-pending.md), needed by S1: the TypeScript compiler version for type checking, the linter with type-aware rules, the formatter, the import-boundary checks (components.md rules), and the project-specific checks (no literal UI text, no sql.raw outside migrations). Checked at primary sources (L-002), given TypeScript 7 (July 2026) and typescript-eslint's support for it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 decision-13 exists with status proposed, Context, Decision and Consequences filled, and primary sources cited
- [x] #2 The TypeScript 7 and typescript-eslint compatibility is stated with its consequence
<!-- AC:END -->
