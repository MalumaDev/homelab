# Constraints

Status: Draft (G0), 2026-10-02. Task: task-6.

Constraints the owner set on the new system. Process rules (no legacy code copied, no sensitive
data, gates) live in [AGENTS.md](../../AGENTS.md) and are not repeated here.

| ID | Constraint | Source |
|---|---|---|
| CON-001 | What `homelab-v2` does is the source of truth for what the new system does; how it was built is not. | Owner, 2026-10-02 (OQ-001, OQ-004) |
| CON-002 | The system serves a team. | Owner, 2026-10-02 (OQ-002) |
| CON-003 | Offline editing and an MCP server with read and write access are in scope, though the legacy project had neither. | Owner, 2026-10-02 (OQ-003) |
| CON-004 | A plugin or theme marketplace, generic kanban or relational boards, native mobile apps and any other AI feature are out of scope for now. | Owner, 2026-10-02 (OQ-003) |
| CON-005 | Read and edit are separate permissions: some users can read a document but not edit it, depending on how its permissions are set. Permissions are inherited, and a document can only narrow what it inherits, never widen it, as in the legacy project (OQ-006). Separate read and edit depart from the legacy project, where read and edit are the same (LD-005). | Owner, 2026-10-02 (OQ-005, OQ-006) |
| CON-006 | Sign-in goes through the team's existing OIDC identity provider, and must work with any standards-compliant OIDC provider: the provider may change, so nothing may depend on one product. | Owner, 2026-10-02 (ASM-001) |
| CON-007 | The interface is multilingual: Italian and English, English by default. Only the interface is translated; document content stays in the language it was written in. | Owner, 2026-10-02 (ASM-004, OQ-008) |
