---
id: TASK-123
title: >-
  The New collection dialog draws its name field and its button with the app's
  styles
status: In Progress
assignee: []
created_date: '2026-11-28 07:38'
updated_date: '2026-11-28 16:33'
labels:
  - bug
dependencies: []
ordinal: 287000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Seen 2026-11-28 in the desktop app (S12 step 5) and the same on main: in views/new-collection.tsx the Name input, the Create collection button and the radio group labels carry no classes, so the field shows no box and the button looks like plain text. Other forms (views/account-form.tsx, the tokens page) use control and primary from ui/styles.ts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The dialog's field, choices and button look as the other forms do, in the stories and the catalogue, with axe
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: fixed on fix/task-123-new-collection-styles: the form spaced (grid), the name field with control, the choices grouped, the button primary; a browser test checks the field's border, the button's fill and the form's spacing (RED: no border); stories with axe; catalogue version 37.
<!-- SECTION:NOTES:END -->
