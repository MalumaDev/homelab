# Stakeholders

Status: Draft (G1), 2026-10-02. Task: task-17.

Roles, not people (AGENTS.md §9). Terms: [domain-model.md](../discovery/domain-model.md).

| Role | Who | What they need | Source |
|---|---|---|---|
| Owner | The person who decides scope, requirements and every gate | A system that matches the team's needs; decisions recorded and traceable | AGENTS.md §5 |
| Member (editor) | A team member who may edit a document | Write, organise and find documents; work with others in real time and offline; be notified of what concerns them | CON-002, CON-003, LD-007 |
| Member (reader) | A team member who may read but not edit a document | Read and find it, comment where allowed, never see edit controls they cannot use | CON-005 |
| Administrator | A member of the admin group | Manage collections, members, groups, git sync and SSH hosts; see the audit | LD-004, LD-015 |
| AI agent | An MCP client acting with one user's token | Read and edit what that user may, its edits recorded as its own | CON-003, CON-009 |
| External viewer | Anyone holding a share link | Read one shared document without signing in | LD-012 |
| Identity provider | The team's OIDC provider, whichever it is | A standard OIDC client; groups delivered as claims | CON-006 |
| Operator | Whoever installs, upgrades and backs up the deployment | One deployment per team, configured without code changes | ASM-002 |

## Open

- [OQ] Whether a reader may comment, or only read: OQ-010.
