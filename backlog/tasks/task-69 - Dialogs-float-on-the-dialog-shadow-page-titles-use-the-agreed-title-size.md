---
id: TASK-69
title: 'Dialogs float on the dialog shadow, page titles use the agreed title size'
status: In Progress
assignee: []
created_date: '2026-10-08 09:01'
updated_date: '2026-10-08 09:02'
labels:
  - bug
dependencies: []
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The client drifted from decision-17 and the agreed prototype (docs/design/shell.css): modal dialogs use the raise shadow instead of the dialog shadow, and h1 is 1.75rem instead of --title-size (1.875rem), which nothing uses. Found while writing DESIGN.md (task-68). Also: the DESIGN.md sidecar shows a serif dialog title, while the prototype and the client use the sans.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every modal dialog uses the dialog shadow
- [ ] #2 h1 uses --display-weight and --title-size
- [ ] #3 The sidecar's dialog snippet uses the sans title
- [ ] #4 make verify passes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-08. RED: design-tokens.test.tsx, expected '28px' to be '30px'; the dialog's box-shadow had no '0px 12px 32px'. GREEN: pnpm exec vitest run packages/client/src/ui/design-tokens.test.tsx, 2 passed.
<!-- SECTION:NOTES:END -->
