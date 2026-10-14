---
id: TASK-88
title: The editor's More story fails now and then
status: To Do
assignee: []
created_date: '2026-10-13 21:23'
updated_date: '2026-10-14 20:34'
labels:
  - bug
dependencies: []
ordinal: 156000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AC-C-01-1's story 'text colour, superscript, subscript, alignment and indent from More' (packages/client/src/views/editor/editor.stories.tsx) failed about one run in three in some sessions with 'Unable to find role="toolbar" and name "Formatting"', first seen in S3b step 7 (which changed the floating bar to offer only what the profile holds) and again in step 10b, then passed six runs in a row. Ruled out: Vite optimizing a new dependency midway (a cold run without node-diff3 pre-bundled showed no optimization). Next: catch a failure with a Playwright trace (vitest run --browser.trace=retain-on-failure), as lesson L-019 says, before changing anything.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The story passes in 20 runs in a row, with the cause found and written in the task
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-14, S3b step 12: the icon picker's story 'Emoji are found by their name in the member's language' failed once in a full make verify (Unable to find role=group name=Emoji) and passed three runs alone: the same family, stories failing under the whole suite's load.

2026-10-14 (task-86): s2b.spec.ts 'a collection moves when dragged by its handle' failed once on firefox-360px in a full make verify, then passed 21 runs alone and a whole suite.

2026-10-14 (S4 step 3): the icon picker's emoji story found: emojibase's lists arrive with a dynamic import, past testing-library's default one second under the whole suite; it now waits ten seconds, as the Lucide stories do. The editor's More story is still open.

2026-10-14 (S4 step 6): the English emoji story 'AC-B-20-2 with emoji on…' failed once in make check (Unable to find role=group name=Emoji, at 1.2 s): step 3's ten-second wait had gone into the Italian story only; now both wait ten seconds.
<!-- SECTION:NOTES:END -->
