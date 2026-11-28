---
id: TASK-119
title: 'A desktop app that works without a server, and with several servers'
status: Done
assignee: []
created_date: '2026-11-26 10:15'
updated_date: '2026-11-28 15:05'
labels: []
dependencies: []
ordinal: 272000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Asked by the owner 2026-11-26, after S8. A person alone downloads the app and uses it with no server (some functions missing: groups, sharing, administration); the app holds connections to several servers and accounts; a local collection is brought onto a server. Research of 2026-11-26 (in the S8 session; sources: https://docs.triliumnotes.org/developer-guide/architecture, https://developers.mattermost.com/contribute/more-info/desktop/architecture, https://docs.affine.pro/docs/workspaces, https://nvd.nist.gov/vuln/detail/cve-2026-54069, https://v2.tauri.app/learn/sidecar-nodejs/): Electron with the unchanged server on the official Node 26 as a child process (Electron 45 carries Node 24, whose BoringSSL lacks argon2); no Rust or Tauri (WebKit on macOS and Linux, Node shipped anyway). The local server on 127.0.0.1, a random port, a secret per launch, Host and Origin checked, no CORS (SiYuan's 2026 advisories). One view per connection with its own session partition, loading each server's own client (Mattermost); a capabilities endpoint hides what local mode lacks. Local to server through the collection archive: history, comments and audit lost in a first version (owner, 2026-11-26), the local copy then read-only with a link. Offline editing against a server a later plan of its own. Phases: decision and spike; local mode only; several connections and moving a collection; offline reading then offline editing of bodies. Open for the owner: git collections in local mode (git bundled on Windows), code signing's budget, agents reaching the local server while the app is closed, offline editing needed at release or reading first.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A plan for the desktop app, its decision and phases, approved by the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-28: S12 closed (docs/plans/s12-desktop-app.md Done). Open after it: task-122, task-125, task-126, task-127, task-128, task-109.
<!-- SECTION:NOTES:END -->
