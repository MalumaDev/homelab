# Out of scope

Status: Approved by the owner (G1), 2026-10-02. Task: task-17.

What the system does not do. Each line has a source; changing one is an owner decision.

| Excluded | Source |
|---|---|
| A plugin or theme marketplace | CON-004 |
| Generic kanban or relational boards, formulas | CON-004 |
| Native mobile apps (the web client is used on mobile browsers) | CON-004 |
| AI features other than the MCP server: no built-in assistant, generation or summaries | CON-004 |
| Local passwords or accounts outside the OIDC provider | CON-006, LD-002 |
| Several teams or tenants in one deployment | ASM-002 |
| Translating document content (only the interface is translated) | CON-007 |
| Generating configuration for a gethomepage.dev dashboard, and any dashboard of tiles, widgets or health checks | Owner, OQ-011; `legacy:server/homepage.ts:1-2` |
| Reusing the legacy code or migrating its codebase | AGENTS.md §1, §3 |
