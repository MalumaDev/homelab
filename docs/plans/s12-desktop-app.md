# S12: the desktop app

Status: **Proposed 2026-11-27**, awaiting the owner's approval of its five proposals. Task: task-119.

A slice asked by the owner on 2026-11-26, after S8, outside the order of
[implementation-plan.md](implementation-plan.md): a person alone downloads an app and uses homelab with no server, with
what makes no sense alone left out (groups, sharing, administration); the same app holds connections to several servers
and accounts; a collection made locally is brought onto a server. Every step that changes how the interface looks
updates its stories and republishes the review catalogue (`frontend.md`).

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What it changes

homelab is a system for a team, run on a server (CON-002, [`scope.md`](../requirements/scope.md)); a desktop app that
works alone is new scope. An engineering change (AGENTS.md §8): step 1 changes the scope (a new capability in area G),
CON-002 (a person alone, in the app only) and [`out-of-scope.md`](../requirements/out-of-scope.md) (native mobile apps
stay out; a desktop app comes in) first, with the owner's word of 2026-11-26 as provenance. Nothing changes for an
installation on a server.

## What the research found (2026-11-26)

Sources in task-119: Trilium's and Mattermost's desktop architectures, AFFiNE's local workspaces, SiYuan's 2026
advisories (CVE-2026-54069), Tauri's guide to a Node.js sidecar.

- **Electron, with the server unchanged on the official Node 26 as a child process.** Electron 45 embeds Node 24, whose
  BoringSSL lacks the Argon2 that local accounts use (decision-29), so the server cannot run inside Electron's own Node.
  Tauri was set aside: it still ships Node for the server, and draws with WebKit on macOS and Linux, a third engine to
  test the client in.
- **The local server on `127.0.0.1`, behind a secret given to the app's window at each launch**, with `Host` and
  `Origin` checked and no CORS: SiYuan's local server was reached by any web page the person opened (CVE-2026-54069).
- **One view per connection, each with its own session storage, loading that server's own client** (Mattermost): the
  client is always the server's release (NFR-044), and the app holds no copy of it for servers. A capabilities endpoint
  tells the client what this installation offers, so local mode hides what it lacks.
- **A local collection moved onto a server through the collection archive** (FR-B-13): in a first version its history,
  comments and audit stay behind (owner, 2026-11-26); the local copy then becomes read-only, with a link to where it
  went.

## What the owner decides before the plan

| Question | Proposal | What it changes |
|---|---|---|
| Git collections in local mode | **Not in the first version**: local mode has database collections only; a person who wants a repository uses a server. Git in the app means shipping git for Windows, its updates and its flaws (task-109), for one person's use | FR (step 1); a task for later |
| Code signing | **Unsigned builds until the first release (S10)**, the warning each system shows said in the download page; signing (a Windows certificate or Azure Trusted Signing, Apple's developer programme for macOS) chosen with its yearly cost before S10 | A decision before S10; nothing in this slice |
| Agents and the local server | **Reached only while the app is open**, at a fixed local port the person may change, with a personal token as on a server (S8); the app's window keeps its per-launch secret. Running the server with the app closed (a background service) is a later task, if asked | FR (step 1); the port a setting |
| Offline against a server | **Left to S7, which serves both**: the app loads each server's own client, so offline reading and editing written once in the client (S7) work in the browser and in the app alike. This slice adds no offline of its own | S7 written for both; this slice smaller |
| Which systems | **Windows first, built and tested here; Linux built and tested in the Linux container (task-118); macOS built but untested** until a Mac is available, said so in the download page | The exit; a task for macOS |

## What it checks again

Step 2 reads, before the decision: Electron's current release and the Node it embeds (whether its BoringSSL has gained
Argon2, which would allow one process instead of two); Node 26's current release; electron-builder against Electron
Forge for installers and updates; and SiYuan's and other local-first apps' advisories since 2026-11-26.

## Criteria

The criteria step 1 adds for local mode, the capabilities endpoint, the local server's protection, several connections
and moving a collection. Every new endpoint joins the authorisation matrix (NFR-015).

**Exit:** a person installs the app on Windows and, with no server and no sign-in, creates a collection and
writes documents, sees no groups, sharing or administration; a web page open in their browser cannot reach the local
server; an agent with a personal token reads and writes there while the app is open; they add a connection to a team's
server, sign in, and switch between the two, each in its own view; they move the local collection onto the server, where
the team sees it, and the local copy is read-only with a link to it; in Italian and English, by keyboard. On Linux the
same, in the container.

## Steps

| # | Step | Criteria | Decision | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first**: the scope (area G), CON-002, `out-of-scope.md`; new FRs and criteria for local mode, the local server's protection, connections, moving a collection; the owner approves | — | — | `doclint.py trace`; the owner's word |
| 2 | **The desktop app's decision**: Electron, the server on its own Node, packaging and updates; the facts above checked again | — | the desktop app's | The owner's acceptance |
| 3 | **The shell, a spike kept**: `packages/desktop`, Electron starting the unchanged server from the Node it ships on `127.0.0.1`, its window opening the client with the per-launch secret; installer size, start time and memory measured | The local server's protection | the desktop app's | A test driving the app with Playwright's Electron support; the measures recorded |
| 4 | **Local mode on the server**: one person, no sign-in page, signed in by the app's secret; the capabilities endpoint; groups, sharing, invitations and administration refused | Local mode's criteria on the server | — | Server tests, the matrix |
| 5 | **Local mode in the client**: what the capabilities leave out hidden; the agents' tokens and their address shown | Local mode's criteria in the interface | — | Stories with axe; the catalogue republished |
| 6 | **Several connections**: the app's list of servers and accounts, added, renamed, removed; one view each with its own session storage; switching from a menu | The connections' criteria | — | The app's tests; stories with axe |
| 7 | **A local collection moved onto a server**: exported locally, imported where the person may create collections, the local copy read-only with a link | The move's criteria | — | Server tests; the app's tests |
| 8 | **The installers**: Windows and Linux built by `make`, unsigned; the download page | — | the desktop app's | Installed and started on Windows and in the Linux container |
| 9 | **End to end and closure**: the exit on Windows and Linux; S12 closed | The exit's criteria | — | `make verify`; S12 closed (AGENTS.md §12.2) |

## Evidence

| Step | RED | GREEN |
|---|---|---|
