# Assumptions

Status: Moved from `docs/discovery/` at G2, 2026-10-02. Task: task-6, task-18.

Assumptions about the new system, and what the owner answered. An unconfirmed one is confirmed,
corrected or withdrawn before a requirement rests on it.

| ID | Assumption | Basis | Status |
|---|---|---|---|
| ASM-001 | The team already runs an OIDC identity provider, and users sign in only through it. | [II] LD-002 | Confirmed 2026-10-02 (owner); sign-in through any standard OIDC provider: CON-006 |
| ASM-002 | One deployment serves one team; there are no tenants. | [II] LD-017, OQ-002 | Confirmed 2026-10-02 (owner) |
| ASM-003 | The team is small: tens of users and thousands of items, not more. Corrected by the owner: small today, but it may grow. | [II] LD-010 and LD-011 only work at small scale; `legacy:server/index.ts:39` ("self-hosted/small-team workspace") | Corrected 2026-10-02 (owner): small today, designed to scale, CON-008 |
| ASM-004 | The interface is in English only. | [II] the legacy client has no translation layer (no i18n library in `legacy:package.json`) | Withdrawn 2026-10-02 (owner): the interface is multilingual, CON-007 |
