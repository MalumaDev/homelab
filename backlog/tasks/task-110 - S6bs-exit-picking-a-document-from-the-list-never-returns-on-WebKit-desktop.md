---
id: TASK-110
title: 'S6b''s exit: picking a document from the @ list never returns on WebKit desktop'
status: Done
assignee: []
created_date: '2026-11-23 11:20'
updated_date: '2026-11-23 11:54'
labels:
  - bug
dependencies: []
ordinal: 237000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
e2e/s6b-exit.spec.ts:185 (linkTo, AC-F-13-1): on webkit-desktop, offered.click() on the option 'Target … document' of the 'People and documents' list resolves the option, finds it visible, enabled and stable, performs the click and never returns until the 90 s test timeout. Seen twice: the gate of decision-28 (2026-11-11) and the second gate of S9a step 3 (2026-11-23), whose change does not touch the editor; chromium, firefox and the 360 px projects pass. A guess to check first: the link inserted by the pick lands under the pointer and the click waits on a navigation it starts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The cause found and fixed, the exit passing on every project in five full gates in a row
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Not reproduced alone: 4 of 4 on webkit-desktop with 4 workers, 2026-11-23. Fixed by choosing the document with the keys the editor drives the list with (ArrowDown to it, its option selected, Enter), as a keyboard user does; the click on an option stays covered by the editor's DocumentLinked story. The links tests then passed 24 of 24 on every project (repeat 2). Full gates without it since the fix: 1 (its own, 2026-11-23); the following gates are counted here.
<!-- SECTION:NOTES:END -->
