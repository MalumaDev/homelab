---
id: TASK-118
title: The tests skipped on Windows run in a Linux container
status: In Progress
assignee: []
created_date: '2026-11-25 13:05'
updated_date: '2026-11-25 22:30'
labels: []
dependencies: []
ordinal: 262000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The gate runs on the developer's Windows workstation and skips five tests every run: AC-NFR-014-2 (packages/server/src/storage/data-dir.test.ts, POSIX file modes, skipped on win32) and AC-B-22-2 and AC-B-23-1 on webkit-desktop and webkit-360px (e2e/s2b.spec.ts, fixme for WebKit's drop position, task-71). The server runs on Linux (decision-8). Add a make target that runs the server's tests in a container with the image's Node (node:26 trixie slim), so AC-NFR-014-2 runs; try the two WebKit drag tests in Playwright's official Linux image, and lift their fixme on Linux only if they pass there. Linux WebKit is not Safari: task-71 stays open for a real Safari. Asked by the owner 2026-11-25, after S11.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AC-NFR-014-2 runs and passes in a Linux container through a make target
- [x] #2 The two WebKit drag tests measured in Playwright's Linux image, their fixme lifted there only if they pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-25: make linux-tests builds the Dockerfile's linux-tests stage (the build stage, node:26 trixie slim, with git and an SSH client, as the node user) and runs the server's tests: 420 passed, 1 skipped (ssh-docker, no Docker inside), AC-NFR-014-2 passing. Limited to packages/server: tools/checks tests read files the image does not hold. Once, under the whole run, AC-B-17-3 'given away' missed its 3 s (rights-change.test.ts); 3 runs of it alone passed. The WebKit drag tests run in the linux-e2e stage (Node 26 with 'playwright install --with-deps webkit'), not Playwright's own image, which carries an older Node than the server's. Three runs with their fixme removed: AC-B-23-1 failed 6 of 6 (both sizes), AC-B-22-2 passed 5 of 6; both fixme kept, task-71 open.
<!-- SECTION:NOTES:END -->
