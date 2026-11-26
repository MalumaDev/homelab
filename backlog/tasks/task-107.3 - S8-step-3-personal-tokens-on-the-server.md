---
id: TASK-107.3
title: 'S8 step 3: personal tokens on the server'
status: In Progress
assignee: []
created_date: '2026-11-26 10:15'
updated_date: '2026-11-26 13:18'
labels: []
dependencies: []
parent_task_id: TASK-107
ordinal: 265000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Plan: docs/plans/s8-agents.md, step 3. mcp_tokens, create, list, revoke; a bearer token beside the session; the agent named in versions, audit and presence.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AC-G-10-1, AC-G-10-2, AC-G-10-3 and AC-G-09-1 for the audit pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The history side of AC-G-09-1 and the agent in presence moved to step 4 (task-107.4), where an agent first changes a document; for now the routes open to agents are GET /api/collections and POST /api/collections/{id}/documents.
<!-- SECTION:NOTES:END -->
