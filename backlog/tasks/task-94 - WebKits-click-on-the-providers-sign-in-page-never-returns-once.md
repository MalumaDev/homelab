---
id: TASK-94
title: 'WebKit''s click on the provider''s sign-in page never returns, once'
status: To Do
assignee: []
created_date: '2026-10-14 19:22'
labels:
  - bug
dependencies: []
ordinal: 173000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen once, 2026-10-14, make check on feature/s4-5-history-audit (which touches no page): s1.spec.ts AC-G-13-1 on webkit-desktop. After 'Esci' (POST /auth/logout 204, then /auth/login?prompt=login, the provider's /auth 303 and its interaction page 200), the page showed the provider's buttons, and the click on 'Carla Example' never returned for 27 s; no request left the page after it. The app's pages send Cross-Origin-Opener-Policy: same-origin and the provider's do not, so the navigation swaps browsing context groups: a WebKit relative of playwright#42731 (task-92) is the first thing to check. Passed in the seven full runs before it that day. Measure as lesson L-023 says before changing anything: a reproduction of sign-out then a click on a cross-origin page without COOP, repeated.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause is found and written here, or the failure is not seen again in 20 full runs
<!-- AC:END -->
