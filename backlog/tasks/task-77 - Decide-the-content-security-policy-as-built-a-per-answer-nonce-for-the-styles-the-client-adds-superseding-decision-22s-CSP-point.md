---
id: TASK-77
title: >-
  Decide the content security policy as built: a per-answer nonce for the styles
  the client adds, superseding decision-22's CSP point
status: In Progress
assignee: []
created_date: '2026-10-12 14:20'
updated_date: '2026-10-12 14:20'
labels: []
dependencies: []
ordinal: 133000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S3a step 7 enforced decision-22's strict CSP and found that React Aria adds <style> elements (presses everywhere; scrolling under a modal on iOS) which style-src 'self' refuses. Built: a per-answer nonce in style-src, given to React Aria by <meta property="csp-nonce">; and @fastify/helmet 13.1.1 while 13.1.2 is under the 7-day release age. The owner chose to record this as a decision superseding decision-22 (2026-10-12). See .agent/decisions-pending.md and docs/plans/s3a-editor-realtime.md, evidence 7b.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A decision superseding decision-22 is proposed with its sources
- [ ] #2 On the owner's acceptance, decision-22 is marked superseded and the documents that cite it name the new decision where the CSP is concerned
<!-- AC:END -->
