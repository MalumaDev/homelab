---
id: TASK-102
title: A document's followers told of a restore's and an outside change's versions
status: To Do
assignee: []
created_date: '2026-10-16 16:23'
labels: []
dependencies: []
ordinal: 192000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S5a step 7 (packages/server/src/content/notifications.ts, a ponytail note on versioned) tells followers (FR-E-07) of versions made while a document is edited. A restore (content/history.ts) and a change brought in from outside a git collection's files (git/tree-recorder.ts) also make versions and tell nobody. Call the notifier's versioned where those versions are written; an outside change has no member as its actor.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A follower is told of a restore by someone else, and of a change from outside, once each
- [ ] #2 The one who restored is not told
<!-- AC:END -->
