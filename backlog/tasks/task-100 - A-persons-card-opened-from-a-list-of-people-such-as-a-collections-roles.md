---
id: TASK-100
title: 'A person''s card opened from a list of people, such as a collection''s roles'
status: To Do
assignee: []
created_date: '2026-10-16 16:23'
labels: []
dependencies: []
ordinal: 190000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
FR-E-15 lists four places a member is shown whose card opens: those present, a comment's author, a mention, a list of people. S5a (docs/plans/s5-working-together.md step 9) did the first three; the roles dialog and the other lists of people (views/access) still show names that open nothing. Use PersonName from packages/client/src/views/person-card.tsx inside a PersonCards provider (packages/client/src/shell/person-cards.tsx) for the collection the list is in.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In the roles dialog, a member's name opens their card, by pointer and by keyboard
- [ ] #2 A story shows it, with axe
<!-- AC:END -->
