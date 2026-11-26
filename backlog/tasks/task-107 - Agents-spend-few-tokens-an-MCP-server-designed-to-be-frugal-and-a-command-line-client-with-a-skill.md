---
id: TASK-107
title: >-
  Agents spend few tokens: an MCP server designed to be frugal, and a
  command-line client with a skill
status: In Progress
assignee: []
created_date: '2026-11-06 17:14'
updated_date: '2026-11-26 08:57'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-26, a new search asked by the owner: is there a better way than an MCP server and a command-line client? Found: a purpose-built CLI beats curl in a skill (Claude Code 94% against 84% of tasks, 1.3 to 1.8 times fewer tokens; https://clawvard.school/blog/designing-tools-for-ai-agents) and keeps the token out of the agent's context; MCP stays the only way for chat applications without a shell, and its revision 2026-07-28 is stateless (https://blog.modelcontextprotocol.io/posts/2026-07-28/); the hybrid is what https://arxiv.org/abs/2610.30157 and https://getunblocked.com/blog/when-to-use-mcp-vs-cli/ advise; MCP's token cost is mostly unused tool schemas (https://www.scalekit.com/blog/mcp-vs-cli-use, https://openrouter.ai/blog/insights/mcp-vs-cli-vs-skills/, vendors' figures). Alternatives looked at and not taken: UTCP (small ecosystem), A2A (agent to agent, not tools), gateways (for many servers), WebMCP (a Chrome origin trial, https://developer.chrome.com/docs/ai/webmcp, to look at again once it ships). The owner chose both on one shared core, with the OpenAPI document published (option A + B). Plan: docs/plans/s8-agents.md.
<!-- SECTION:NOTES:END -->
