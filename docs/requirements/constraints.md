# Constraints

Status: Moved from `docs/discovery/` at G2, 2026-10-02. Task: task-6, task-18.

Constraints the owner set on the new system. Process rules (no legacy code copied, no sensitive
data, gates) live in [AGENTS.md](../../AGENTS.md) and are not repeated here.

| ID | Constraint | Source |
|---|---|---|
| CON-001 | What `homelab-v2` does is the source of truth for what the new system does; how it was built is not. | Owner, 2026-10-02 (OQ-001, OQ-004) |
| CON-002 | The system serves a team. The desktop app also lets one person use it alone on their computer (local mode), with what only a team needs left out (FR-G-23). | Owner, 2026-10-02 (OQ-002); local mode, owner, 2026-11-26 (task-119) |
| CON-003 | Offline editing and an MCP server with read and write access are in scope, though the legacy project had neither. | Owner, 2026-10-02 (OQ-003) |
| CON-004 | A plugin or theme marketplace, generic kanban or relational boards, native mobile apps and any other AI feature are out of scope for now. | Owner, 2026-10-02 (OQ-003) |
| CON-005 | Read and edit are separate permissions: some users can read a document but not edit it, depending on how its permissions are set. Permissions are inherited, and a document can only narrow what it inherits, never widen it, as in the legacy project (OQ-006). Separate read and edit depart from the legacy project, where read and edit are the same (LD-005). | Owner, 2026-10-02 (OQ-005, OQ-006) |
| CON-006 | Sign-in goes through the team's existing OIDC identity provider, through accounts the system keeps itself, or both, as configured, so that homelab can be used with no provider. The OIDC sign-in must work with any standards-compliant OIDC provider: the provider may change, so nothing may depend on one product. | Owner, 2026-10-02 (ASM-001); accounts the system keeps, owner, 2026-11-25 (task-116) |
| CON-007 | The interface is multilingual: Italian and English, English by default. Only the interface is translated; document content stays in the language it was written in. | Owner, 2026-10-02 (ASM-004, OQ-008) |
| CON-008 | The system is designed to scale, with no fixed ceiling. Today: 20 people, 5 working at the same time. AI agents working through the MCP server (CON-003) also read and edit documents, and count as concurrent editors. Legacy choices that only work at small scale (LD-010, LD-011) are not a model. | Owner, 2026-10-02 (ASM-003, OQ-007) |
| CON-009 | An edit an AI agent makes through the MCP server is the agent's: the history, the audit and notifications show it as an agent's edit, linked to the user whose token the agent uses. This departs from the legacy project, where an MCP token acts as its user (LD-016). | Owner, 2026-10-02 (OQ-009) |
| CON-010 | A user who may read a document may also comment on it; editing needs the edit permission. | Owner, 2026-10-02 (OQ-010) |
| CON-011 | The content in `homelab-v2` is demo content only. Moving it into the new system is allowed, not required, and need not keep its history or permissions. | Owner, 2026-10-02 (OQ-012) |
| CON-012 | Notifications are shown in the system only for now, but other channels (e-mail, chat) must be addable later without changing which notifications are sent or to whom. | Owner, 2026-10-03 (OQ-024) |
