---
id: decision-31
title: >-
  The desktop app: Electron as the window, the unchanged server on its own Node,
  electron-builder
date: '2026-11-27 16:00'
status: accepted
---
## Context

S12 ([`docs/plans/s12-desktop-app.md`](../../docs/plans/s12-desktop-app.md), step 2, task-119.2) builds a desktop app
for FR-G-23 to FR-G-27: local mode with no server, the local server protected (FR-G-24), the computer's git
(FR-G-25), several connections (FR-G-26), a local collection moved onto a server (FR-G-27). Windows first, Linux in
the container, macOS built but untested; unsigned for now (owner, 2026-11-27). The server is Node 26 running its
TypeScript directly (decision-8, decision-9), with `better-sqlite3`, a native module, and passwords hashed with
`node:crypto`'s Argon2 (decision-29). Choosing a desktop runtime and a packager is a new tool (AGENTS.md §12.1).

### Findings (2026-11-27; the research of 2026-11-26 in task-119 checked again)

1. **Electron's own Node cannot run the server.** Electron 45.4.1 (2026-11-19, the latest stable; Chromium 156, Node
   24.22.3) embeds Node on BoringSSL. Measured on the development workstation: `crypto.argon2` exists there but
   `argon2Sync('argon2id', …)` throws "Argon2 algorithm not supported". Local accounts are not used in local mode, but
   the server would then run on a second Node line (24 against the image's 26) and `better-sqlite3` would have to be
   rebuilt for Electron's ABI at every Electron upgrade. Electron 46 (alpha, Node 26.13.1) does not change BoringSSL.
2. **The official Node 26 beside it.** Node 26 is LTS ("Lithium") since 26.13.0 (2026-10-28); 26.13.1
   (2026-11-10) is a security release (nodejs.org/dist/index.json). The app ships the same official Node binary the
   image runs and starts the server with `child_process.spawn`;
   Electron's `utilityProcess` forks Electron's own Node, so it does not help (electronjs.org, utility-process).
3. **Packaging.** electron-builder (26.15.x; 27 in alpha) makes NSIS installers for Windows and AppImage and `.deb`
   for Linux natively, and carries an updater (electron-updater). Electron Forge is Electron's own tool, but its NSIS
   and AppImage makers wrap electron-builder, and its documentation sends publishing, auto-update and code signing to
   electron-builder (electron.build, electron-forge; blog.openreplay.com).
4. **Tauri set aside again.** It still needs the same Node sidecar for this server; its window is WebView2 on Windows
   but WebKit on macOS and Linux, a third engine for the client (task-119's research).
5. **No app, a browser.** The server alone as a background program opened in the default browser needs no Electron,
   but a web page in the same browser shares its origin rules with the local server's, the window's secret travels
   in an address, and the connections of FR-G-26 become tabs the app cannot keep apart.
6. **What a local server must refuse.** Since 2026-11-26: CVE-2026-58169 (a local server trusting loopback callers,
   bypassed by DNS rebinding), CVE-2026-61546 (an MCP server with DNS-rebinding protection turned off), alongside
   SiYuan's CVE-2026-54069. The `Host` and `Origin` checks of FR-G-24, a secret rather than the caller's address, and
   no CORS answer all three.
7. **Tests.** Playwright drives Electron (`_electron.launch`), so the app's tests run in the same runner as the
   end-to-end suite.

### Options

| Option | For | Against |
|---|---|---|
| **Electron as the window, the unchanged server on the official Node 26 as a child process, electron-builder** | The server runs exactly as in the image: one Node line, `better-sqlite3` as built for Node, Argon2; Chromium as in the browsers tested; installers for Windows and Linux from one tool | Two runtimes in the download (Electron and Node, measured in step 3); two processes |
| Electron alone, the server in its main process | One runtime, one process | Argon2 missing (finding 1); Node 24 instead of 26; `better-sqlite3` rebuilt per Electron release |
| Tauri with the Node sidecar | A smaller window runtime | Node shipped anyway; WebKit on macOS and Linux; Rust in the build |
| No app: the server in the background, the default browser | Nothing new to build for the window | The local server shares the browser with every page; FR-G-26's separate views lost (finding 5) |

## Decision

Accepted by the owner on 2026-11-27:

1. The desktop app is **Electron**, latest stable at each release seven days old (decision-9), in a new workspace
   package `packages/desktop`; its main process only manages windows, connections and the local server, and loads no
   remote code into a privileged context (context isolation and the sandbox on, no Node in any page).
2. The **local server is the unchanged server**, run by the **official Node 26 binary** the image runs, shipped with
   the app and started with `child_process.spawn` on `127.0.0.1`, with local mode switched on by its settings
   (FR-G-23); stopped with the app.
3. The window is signed in by a **secret made at each launch**, passed to the server through its environment and to
   the window by the main process, never written to disk; `Host` and `Origin` are checked as FR-G-24 says.
4. Each **connection is a view with its own session partition** (`persist:<connection>`), loading that server's own
   client; removing a connection clears its partition (FR-G-26).
5. **electron-builder** packages it: NSIS for Windows, AppImage for Linux, unsigned (owner, 2026-11-27); no automatic
   updates in this slice, a new release downloaded from the download page; electron-updater a later choice.
6. The app's tests drive it with **Playwright's Electron support**.

## Consequences

- Two runtimes to keep current, Electron and Node; the Node in the app moves with the image's (decision-8).
- The download is larger than the browser's nothing; step 3 measures it, with start time and memory.
- If Electron's Node gains Argon2 and runs Node 26, folding the server into Electron's main process is a new decision.
- Automatic updates and signing are later decisions (owner, 2026-11-27).

Sources (2026-11-27): releases.electronjs.org (45.4.1, 46.0.0-alpha.13); electronjs.org/docs/latest/api/utility-process;
electronjs.org/docs/latest/tutorial/process-model; nodejs.org/dist/index.json; electron.build/docs/features/electron-forge;
blog.openreplay.com/packaging-distributing-electron-apps; newreleases.io/project/github/electron-userland/electron-builder;
nvd.nist.gov/vuln/detail/cve-2026-58169; tenable.com/cve/CVE-2026-61546; nvd.nist.gov/vuln/detail/cve-2026-54069;
github.com/electron/electron/issues/41720 (BoringSSL and Node's crypto); task-119's sources of 2026-11-26. The Argon2
measure: Electron 45.4.1 on Windows 11, `crypto.argon2Sync('argon2id', …)`, 2026-11-27.
