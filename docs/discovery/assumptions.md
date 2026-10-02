# Assumptions

Status: Draft (G0), 2026-10-02. Task: task-6.

Assumptions about the new system that nobody has confirmed. Each one moves to
`docs/requirements/assumptions.md` at G2, or is withdrawn.

| ID | Assumption | Basis | Status |
|---|---|---|---|
| ASM-001 | The team already runs an OIDC identity provider, and users sign in only through it. | [II] LD-002 | Unconfirmed |
| ASM-002 | One deployment serves one team; there are no tenants. | [II] LD-017, OQ-002 | Unconfirmed |
| ASM-003 | The team is small: tens of users and thousands of items, not more. | [II] LD-010 and LD-011 only work at small scale; `legacy:server/index.ts:39` ("self-hosted/small-team workspace") | Unconfirmed |
| ASM-004 | The interface is in English only. | [II] the legacy client has no translation layer (no i18n library in `legacy:package.json`) | Unconfirmed |
