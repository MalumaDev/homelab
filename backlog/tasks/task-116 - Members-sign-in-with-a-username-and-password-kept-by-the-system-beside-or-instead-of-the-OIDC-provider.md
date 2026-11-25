---
id: TASK-116
title: >-
  Members sign in with a username and password kept by the system, beside or
  instead of the OIDC provider
status: In Progress
assignee: []
created_date: '2026-11-25 08:03'
updated_date: '2026-11-25 09:42'
labels: []
dependencies: []
ordinal: 252000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner chose on 2026-11-25 (option B, after comparing it with an outside OIDC provider such as Authelia) that homelab can be used without an OIDC provider: accounts with a username and password kept by the system itself, so installing homelab is enough to use it. This reverses CON-006, LD-002, FR-A-01, AC-A-01-2 and the out-of-scope line on local passwords, an engineering change (AGENTS.md §8): the requirements change first, then a decision on how passwords are stored (node:crypto scrypt, no new library, proposed), then a plan. Open for the owner: who creates accounts, whether OIDC and local accounts work together, how groups are given to local accounts, how a forgotten password is reset without e-mail, how the first administrator is made.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The owner's choices, 2026-11-25: accounts created by an administrator only, who gives their groups (no sign-up); OIDC and local accounts each switched on by configuration, either or both; a forgotten password reset by an administrator to a temporary one the member must change at the next sign-in; the first administrator made from a page shown at the first start, while no account exists (a guard against someone else reaching it first to be proposed in the plan).
<!-- SECTION:NOTES:END -->
