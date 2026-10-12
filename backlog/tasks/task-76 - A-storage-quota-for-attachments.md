---
id: TASK-76
title: A storage quota for attachments
status: To Do
assignee: []
created_date: '2026-10-12 13:59'
labels: []
dependencies: []
ordinal: 132000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S3a step 7 (docs/plans/s3a-editor-realtime.md) limits each attachment to HOMELAB_ATTACHMENT_LIMIT and uploads to HOMELAB_UPLOAD_RATE a minute (NFR-012), but nothing limits the total a member or a collection stores. Decide with the owner whether a quota is needed (per member, per collection or per instance), then add it as a requirement before the code (AGENTS.md section 8).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The owner has decided whether a quota is needed and at which level
- [ ] #2 If it is: an upload past it is refused naming the quota, and an administrator sees what is used
<!-- AC:END -->
