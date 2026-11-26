---
id: TASK-107
title: >-
  Agents spend few tokens: an MCP server designed to be frugal, and a
  command-line client with a skill
status: In Progress
assignee: []
created_date: '2026-11-06 17:14'
updated_date: '2026-11-26 09:24'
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

2026-11-26, a deeper search asked by the owner, the future desktop app included. Comparable products: Outline's MCP at /mcp with OAuth and API keys (https://mcp.directory/blog/outline-mcp-complete-guide-2026, third party), Notion's remote MCP with OAuth (https://developers.notion.com/docs/get-started-with-mcp), Atlassian Rovo OAuth 2.1 with API tokens for headless use (https://developer.atlassian.com/cloud/rovo-mcp/guides/configuring-authentication-via-api-token/), Slack's remote MCP (https://docs.slack.dev/ai/slack-mcp-server/), Figma remote plus a local server in its desktop app (https://help.figma.com/hc/en-us/articles/35281385065751). Chat applications: claude.ai's request headers a beta for few organisations, OAuth advised per person (https://claude.com/docs/connectors/custom/remote-mcp); ChatGPT OAuth only (https://developers.openai.com/api/docs/guides/custom-mcp-server); both from their cloud. Claude Desktop takes local .mcpb bundles without OAuth (https://claude.com/docs/connectors/building/mcpb.md). Desktop control: Windows' agent connectors are MCP servers (https://learn.microsoft.com/en-us/windows/ai/mcp/overview, prerelease); computer use a fallback; WebMCP a Chrome origin trial. CLI against MCP measurements conflict (https://www.mindstudio.ai/blog/mcp-servers-35x-more-tokens-cli-tools-reliability-benchmark, https://dev.to/webramos/mcp-vs-cli-for-ai-agents-a-real-aws-benchmark-and-why-the-popular-narrative-asks-the-wrong-4h8): tool design matters more than transport. Security: https://cheatsheetseries.owasp.org/cheatsheets/MCP%5FSecurity%5FCheat%5FSheet.html. The owner chose coding agents with a shell, such as Claude Code, for now; chat applications (OAuth) and the desktop app later on the same core.
<!-- SECTION:NOTES:END -->
