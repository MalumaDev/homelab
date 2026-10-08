---
id: TASK-62
title: >-
  The client's Tailwind utilities are generated, in the product and in the
  stories
status: Done
assignee: []
created_date: '2026-10-08 06:28'
updated_date: '2026-10-08 06:42'
labels:
  - bug
dependencies: []
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Step 2 of S2a (task-60.2) added @tailwindcss/vite to packages/client/package.json but never registered the plugin in packages/client/vite.config.ts. The built CSS holds the tokens and Tailwind's base but no utility classes, so every className such as flex or w-64 has no effect, in the product and in the Storybook stories. Found in S2a step 9: a tree row was display:block and its nav 1200px wide. Behaviour and axe tests passed because they do not look at layout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The built client CSS contains the utilities the components use
- [x] #2 A story test fails when a utility class has no effect
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Fixed on feature/s2a-9-tree-screens (S2a step 9): tailwindcss() registered in packages/client/vite.config.ts; the long-title story of the sidebar tree fails without it. Lesson L-015.
<!-- SECTION:NOTES:END -->
