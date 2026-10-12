---
id: TASK-80
title: >-
  Decide how a document's JSON is drawn as HTML without a DOM, for the share
  page, the HTML export and printing (FR-B-24)
status: In Progress
assignee: []
created_date: '2026-10-12 21:20'
updated_date: '2026-10-12 21:20'
labels: []
dependencies: []
ordinal: 136000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S3a step 8 (docs/plans/s3a-editor-realtime.md) draws the editor's JSON as HTML so that nothing markdown lacks is lost: the share link's page, a document exported as one HTML file, and printing (FR-B-24, AC-B-24-1..3, AC-C-15-1). decision-21 excludes @tiptap/html on the server (happy-dom). A decision picks the renderer and how each of the three uses it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A decision is proposed with its sources and alternatives
- [ ] #2 On the owner's acceptance it is marked accepted and the documents it affects updated
<!-- AC:END -->
