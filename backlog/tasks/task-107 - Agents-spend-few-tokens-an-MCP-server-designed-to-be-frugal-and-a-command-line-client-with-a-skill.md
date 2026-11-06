---
id: TASK-107
title: >-
  Agents spend few tokens: an MCP server designed to be frugal, and a
  command-line client with a skill
status: To Do
assignee: []
created_date: '2026-11-06 17:14'
labels: []
dependencies: []
ordinal: 215000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Chosen by the owner on 2026-11-06 for S8 (docs/plans/implementation-plan.md), after a reading of the sources: Anthropic's code execution with MCP (https://www.anthropic.com/engineering/code-execution-with-mcp), Cloudflare's Code Mode (https://infoq.com/news/2026/04/cloudflare-code-mode-mcp-server), measurements of CLI against MCP (https://www.checklyhq.com/blog/mcp-vs-cli-token-efficiency/). 1) The MCP server of FR-G-07 spends few tokens: a handful of tools with short descriptions, documents as markdown, a document's outline then one section, changes as a replacement of a passage rather than the whole document, search returning passages with limits and pages; a token budget measured (an NFR). 2) A command-line client over the existing HTTP API and its contract, with the same personal token and the same attribution (FR-G-09, FR-G-10), and a short skill file that teaches an agent to use it. Not chosen: running an agent's code on the server (code mode), for the sandbox it needs; git collections read by cloning stay a read-only use. Their FR, NFR and acceptance criteria are written in S8's first step, and the CLI needs a decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 S8's plan holds both, with their requirements and the token budget
<!-- AC:END -->
