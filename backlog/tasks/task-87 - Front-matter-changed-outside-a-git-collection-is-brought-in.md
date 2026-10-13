---
id: TASK-87
title: Front matter changed outside a git collection is brought in
status: To Do
assignee: []
created_date: '2026-10-13 20:51'
labels:
  - bug
dependencies: []
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found in S3b step 10a (task-84.10): a file changed outside the system is merged into its document by its body only. A title, place (folder), order, tags, status or icon changed in its front matter, or a file moved to another folder, is not applied to the document, and the next layout of the tree writes the file back as the database has it, so that change is lost from the files (its commit stays in the history). Decision-25 point 9 matches files by the id of their front matter. Requirements: FR-C-06 (nothing held back or lost), FR-B-02.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A title, a folder, tags and a status changed outside are the document's after it is brought in, and the next commit keeps them
<!-- AC:END -->
