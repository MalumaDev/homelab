---
id: TASK-8
title: Remove the other project's conventions from AGENTS.md
status: In Progress
assignee: []
created_date: '2026-10-02 17:00'
updated_date: '2026-10-02 17:12'
labels:
  - process
dependencies: []
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Owner (2026-10-02): AGENTS.md carries IDs and conventions of another project (lessons L-009, L-030, L-033, decision PROC-003, plan prefixes S7-, LS-, EB-, ML-, OPS9-, sections of a docs/engineering/workflow.md that does not exist, an OpenAPI client and translation catalogues). Remove them; docs/engineering/ files are created when a phase needs them.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AGENTS.md cites no ID or document of another project
- [x] #2 docs/engineering/README.md exists and says guides are added when needed
- [x] #3 tools/doclint.py check reports 0 problems
<!-- AC:END -->
