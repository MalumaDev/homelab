---
id: TASK-79
title: >-
  The page's CSP nonce made the way Vite documents (html.cspNonce), not written
  by hand
status: To Do
assignee: []
created_date: '2026-10-12 14:47'
labels: []
dependencies: []
ordinal: 135000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
decision-23 (proposed 2026-10-12) settles a per-answer nonce in style-src for the styles React Aria adds. S3a step 7 wrote <meta property="csp-nonce"> into the page by hand. Vite's documented way is html.cspNonce: the build writes a placeholder on its script, style and link elements and in the meta element, and the server replaces it with a unique value per request (https://vite.dev/guide/features#content-security-policy-csp). Do it after decision-23 is accepted.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The client is built with html.cspNonce set to a placeholder and the server replaces every occurrence per answer
- [ ] #2 client.test.ts AC-NFR-013-2 still holds, and the end-to-end suite shows no CSP violation
<!-- AC:END -->
