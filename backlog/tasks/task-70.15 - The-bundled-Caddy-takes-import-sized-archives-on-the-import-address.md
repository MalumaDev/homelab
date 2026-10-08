---
id: TASK-70.15
title: The bundled Caddy takes import-sized archives on the import address
status: To Do
assignee: []
created_date: '2026-10-08 19:58'
labels: []
dependencies: []
parent_task_id: TASK-70
ordinal: 117000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
S2b step 12 changed deploy/Caddyfile so that the import address (POST /api/collections/{id}/import) takes bodies as large as HOMELAB_IMPORT_LIMIT, every other request staying at 10 MB (decision-19 point 7). It was not run: Docker was not running. Run make e2e-image, and import an archive larger than 10 MB through the bundled Caddy.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 make e2e-image passes with the new Caddyfile
- [ ] #2 An archive over 10 MB imports through the bundled Caddy; any other request over 10 MB is refused
<!-- AC:END -->
