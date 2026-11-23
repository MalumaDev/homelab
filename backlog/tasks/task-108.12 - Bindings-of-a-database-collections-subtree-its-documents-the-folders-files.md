---
id: TASK-108.12
title: 'Bindings of a database collection''s subtree: its documents the folder''s files'
status: In Progress
assignee: []
created_date: '2026-11-23 14:09'
updated_date: '2026-11-23 22:26'
labels: []
dependencies: []
parent_task_id: TASK-108
ordinal: 239000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S9a step 5b (docs/plans/s9-git-administration.md), split from step 5 on 2026-11-23: a document's subtree in a database collection bound to a branch and a folder of a remote, its documents becoming the folder's files with a repository of the binding's own; never nested; the binding of a subtree removed with its documents staying in the system. Today whether a document lives in git is decided for its whole collection in about six places (content, tree, realtime, export and import, the tree recorder): each must ask for the document instead. AC-G-01-1, AC-G-01-3 (removal); the authorisation matrix and the audit.
<!-- SECTION:DESCRIPTION:END -->
