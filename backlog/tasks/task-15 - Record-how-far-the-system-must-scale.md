---
id: TASK-15
title: Record how far the system must scale
status: In Progress
assignee: []
created_date: '2026-10-02 18:51'
updated_date: '2026-10-02 18:51'
labels:
  - discovery
dependencies: []
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Owner answer to OQ-007 (2026-10-02): no fixed ceiling, design it to scale; today 20 people, 5 working at the same time; AI agents may also work on documents (through the MCP server, CON-003), so they count as concurrent editors.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OQ-007 is Resolved with the owner's answer and date
- [x] #2 constraints.md records today's size, the need to scale and agents as editors
- [x] #3 How agent edits are attributed is an open question
<!-- AC:END -->
