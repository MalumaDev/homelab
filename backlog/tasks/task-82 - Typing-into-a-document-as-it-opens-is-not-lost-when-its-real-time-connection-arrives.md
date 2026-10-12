---
id: TASK-82
title: >-
  Typing into a document as it opens is not lost when its real-time connection
  arrives
status: To Do
assignee: []
created_date: '2026-10-12 22:28'
labels:
  - bug
dependencies: []
ordinal: 138000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The document editor is made again when its real-time connection arrives (DocumentEditor's extensions include the collaboration caret, which needs the provider). A member who clicks into the text and types before that moment loses the focus, and in WebKit the keys typed go nowhere (seen in e2e/s3a-document-out.spec.ts, S3a step 8, which now waits for Saved first). Keep the editor and its focus when the connection arrives, for example by adding the caret without remaking the editor.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A member who types as soon as the document opens finds every key typed in the text, on Chromium, Firefox and WebKit
- [ ] #2 An end-to-end test types before the connection arrives and holds it
<!-- AC:END -->
