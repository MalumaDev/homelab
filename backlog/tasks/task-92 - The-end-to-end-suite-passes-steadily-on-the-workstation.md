---
id: TASK-92
title: The end-to-end suite passes steadily on the workstation
status: Done
assignee: []
created_date: '2026-10-14 13:00'
updated_date: '2026-10-14 18:28'
labels:
  - bug
dependencies: []
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Under the whole suite (six workers, three browsers, two sizes) tests fail at random, mostly on Firefox desktop: s3a-exit waiting for its page, and once six Firefox tests hung for 15 minutes (2026-10-14, two make check runs of a commit of documents only). Related: task-88 (stories under load), task-90 (SQLite's fsync stopping the server). Until this is done, a commit of documents only is joined to make verify-fast (owner, 2026-10-14, AGENTS.md section 12.1). First measure as lesson L-023 says (the server's event-loop delay, the browser's state at the failure), before changing anything.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 make verify passes five runs in a row with the causes written in the task
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-14, make verify before merging task-91.3 (a branch that touches no page these tests use): run 1 failed AC-B-22-2 on firefox-desktop (collection link not visible within 5 s; passed 3 of 3 alone); run 2 failed s1 'an administrator creates a shared collection' and s3a-exit on firefox-desktop; run 3 passed.

2026-10-14, make check on feature/s4-4-restore (no page of these tests changed), three runs, each one end-to-end test failed, a different one each time: s1 'an administrator creates a shared collection' firefox-360px (Firefox protocol error in browserContext.close); s3a-attachments webkit-360px and s3a-exit firefox-desktop (timeouts); s2b AC-B-22-2 firefox-360px. Every unit, integration and component test passed.

2026-10-14, cause found (lesson L-023, measured): the server's event loop is not it (probe in e2e/serve.ts, E2E_PROBE: at s3a-exit's failure its delay was at most 471 ms; five runs, median 25 ms, max 847 ms) and no process is left over from the unit tests. The trace of s3a-exit on firefox-desktop: a new page's goto never resolved, for 72 s, while its requests, the collab ticket and the WebSocket all completed: Firefox navigated, Playwright never saw it. Reproduced without the app: a second page of a Firefox context navigating to a plain HTTP server that sends Cross-Origin-Opener-Policy: same-origin stays at about:blank for 24 to 29 of 60 navigations, even with waitUntil commit and one worker; without the header 0 of 60; Chromium and WebKit 0. Our server sends that header (helmet's default, decision-23). It is playwright#42731 (Firefox only, fixed for v1.64 by #42788, closed 2026-09-22): the same reproduction on Playwright 1.64.0 stuck 0 of 60, on 1.63.0 24 of 60. Remedy proposed to the owner: Playwright 1.63.0 to 1.64.0 (old enough for minimumReleaseAge at 2026-10-14 20:44 UTC). Also seen once: tools/checks/repository-checks.test.ts 'the client imports nothing from the server' past Vitest's 5 s under load.

2026-10-14: Playwright 1.64.0 installed (owner's approval, with a minimumReleaseAge exception until it is 7 days old); make verify passed five runs in a row (each: 312 unit and integration, 34 and 115 component, 134 end-to-end). Lesson L-025.
<!-- SECTION:NOTES:END -->
