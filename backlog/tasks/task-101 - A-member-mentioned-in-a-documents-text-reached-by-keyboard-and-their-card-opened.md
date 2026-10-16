---
id: TASK-101
title: >-
  A member mentioned in a document's text reached by keyboard, and their card
  opened
status: To Do
assignee: []
created_date: '2026-10-16 16:23'
labels: []
dependencies: []
ordinal: 191000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In S5a step 9 a mention in the text opens the member's card when clicked (packages/client/src/views/editor/mention-cards.ts), but the keyboard cannot reach it: the editor's text is one contenteditable, and a mention node takes no focus. A comment's mention and a face of those present are buttons already. Find how the editor lets a keyboard user act on the mention under the caret (for example a key while the caret is beside it) without breaking typing, and check it with a screen reader as NFR-020 asks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 With the caret beside a member's mention, a documented key opens their card, and Escape returns to the text
- [ ] #2 Typing around a mention is unchanged
<!-- AC:END -->
