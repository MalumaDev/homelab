---
id: TASK-133
title: >-
  In the 360 px end-to-end tests a click on Create document is sometimes not
  taken
status: To Do
assignee: []
created_date: '2026-12-01 16:03'
labels:
  - bug
dependencies: []
ordinal: 306000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Found 2026-12-01 (S10 step 8): three gates failed on 360 px end-to-end tests the change did not touch: s5b-pins (firefox-360px, Unpin not in the menu), s6b-exit twice (firefox-360px: after Before the release was made, the click on Create document for Release had no effect, the page staying on the collection with the title filled, error-context.md), s2a (chromium-360px). Likely a click arriving before the page is ready under the gate's load. The test should wait until the click has taken effect, never weaken a check; then the other two looked at for the same cause.
<!-- SECTION:DESCRIPTION:END -->
