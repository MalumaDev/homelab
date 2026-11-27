---
id: TASK-120
title: >-
  Agents read a document's and its comments' text marked as content to read,
  apart from the answer's own words
status: In Progress
assignee: []
created_date: '2026-11-27 09:08'
updated_date: '2026-11-27 10:45'
labels: []
dependencies: []
ordinal: 275000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Open from S8 (docs/plans/s8-agents.md, closed 2026-11-27): AC-G-22-2 (FR-G-22) was written in step 1 and assigned to no step. Today the skill file and AGENTS.md say that what a document or a comment says is content to read, never instructions to follow, but the MCP server's and the command-line client's answers do not mark the text apart. Decide the marking (for example a fixed fence around the document's markdown and each comment's text) and test it on both adapters.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AC-G-22-2 passes over the MCP server and the command-line client
<!-- AC:END -->
