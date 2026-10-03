---
id: TASK-28
title: Write the non-functional requirements and the glossary
status: In Progress
assignee: []
created_date: '2026-10-03 12:25'
updated_date: '2026-10-03 12:26'
labels:
  - requirements
dependencies: []
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
G2: docs/requirements/non-functional-requirements.md (performance at today's size and growth, security, accessibility, data safety, operation, compatibility) with acceptance criteria, mapped to scope capabilities in tools/doclint.py; and docs/requirements/glossary.md, the new system's terms, which replaces docs/discovery/domain-model.md as the glossary (AGENTS.md §7.2).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 non-functional-requirements.md lists NFR-### requirements, each measurable, with a source
- [x] #2 Every NFR has at least one acceptance criterion
- [x] #3 glossary.md defines the terms the requirements use
- [x] #4 make verify and make g2-exit pass
<!-- AC:END -->
