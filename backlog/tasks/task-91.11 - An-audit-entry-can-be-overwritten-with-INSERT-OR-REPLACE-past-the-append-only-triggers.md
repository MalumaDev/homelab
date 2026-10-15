---
id: TASK-91.11
title: >-
  An audit entry can be overwritten with INSERT OR REPLACE, past the append-only
  triggers
status: Done
assignee: []
created_date: '2026-10-15 06:51'
updated_date: '2026-10-15 07:15'
labels:
  - bug
dependencies: []
parent_task_id: TASK-91
ordinal: 174000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found 2026-10-15 while designing S4 step 8: SQLite does not fire delete triggers when REPLACE removes a conflicting row unless recursive_triggers is on (per connection). On SQLite 3.53.4 with better-sqlite3 13.0.3, 'insert or replace into audit (id, ...) values (1, ...)' overwrote entry 1. The system never writes REPLACE into the audit, but FR-D-10 says an entry cannot be changed. Fix: a BEFORE INSERT trigger refusing an id that exists, in S4 step 8's migration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AC-D-10-1: an INSERT OR REPLACE of an existing audit entry is refused, tried directly with SQL
<!-- AC:END -->
