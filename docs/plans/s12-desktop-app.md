# S12: the desktop app

Status: **Approved by the owner 2026-11-27** with its five proposals, the first and third as the owner changed them (git collections in local mode with the computer's git; the background later, with an icon while it runs), the second as "no signing for now". Decision: decision-31 (Electron as the window, the unchanged server on the official Node 26, electron-builder), accepted 2026-11-27. Task: task-119 (subtasks task-119.1 to task-119.9); the background, after it, is task-122.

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
| Git collections in local mode | **Allowed, with the git installed on the computer**: the app ships no git; it looks for one when a git collection is first needed, and if none is found, or one older than the release fixing the flaws of 2026-11-10 (task-109), it says so and asks the person to install it, with where to get it. Database collections need no git. **Owner, 2026-11-27: git collections in local mode, the app asking for git when it is needed** | FR and criteria (step 1); the check in steps 4 and 5 |
| Code signing | **Unsigned builds**, the warning each system shows said in the download page; signing (a Windows certificate or Azure Trusted Signing, Apple's developer programme for macOS) left for later. **Owner, 2026-11-27: no signing for now** | Nothing in this slice |
| Agents and the local server | **Reached only while the app is open**, at a fixed local port the person may change, with a personal token as on a server (S8); the app's window keeps its per-launch secret. **Owner, 2026-11-27: running in the background comes later**, as a task of its own: the app's icon in the notification area (Windows) or the menu bar (macOS) while it runs, with a menu to open it, stop it and start it at sign-in; closing the window says once that it keeps running there | FR (step 1); the port a setting; task-122 for the background |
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
writes documents; asks for a git collection and, with no git on the computer, is asked to install it, then has it; sees no groups, sharing or administration; a web page open in their browser cannot reach the local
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
| 4 | **Local mode on the server**: one person, no sign-in page, signed in by the app's secret; the capabilities endpoint, saying whether a usable git was found; groups, sharing, invitations and administration refused | Local mode's criteria on the server | — | Server tests, the matrix |
| 5 | **Local mode in the client**: what the capabilities leave out hidden; the agents' tokens and their address shown; a git collection asked for without a usable git, the request to install it | Local mode's criteria in the interface | — | Stories with axe; the catalogue republished |
| 6 | **Several connections**: the app's list of servers and accounts, added, renamed, removed; one view each with its own session storage; switching from a menu | The connections' criteria | — | The app's tests; stories with axe |
| 7 | **A local collection moved onto a server**: exported locally with its attachments, which the archive then carries for every member (task-75, owner, 2026-11-27), imported where the person may create documents, the local copy read-only with a link | The move's criteria | — | Server tests; the app's tests |
| 8 | **The installers**: Windows and Linux built by `make`, unsigned; the download page, which advises the system's disk encryption (BitLocker, FileVault, LUKS): the app has no lock of its own, since its data are not encrypted and a lock would hide only the window (owner, 2026-11-28: no lock for now) | — | the desktop app's | Installed and started on Windows and in the Linux container |
| 9 | **End to end and closure**: the exit on Windows and Linux; S12 closed | The exit's criteria | — | `make verify`; S12 closed (AGENTS.md §12.2) |

## Evidence

| Step | RED | GREEN |
|---|---|---|
| 1 | — (requirements only) | 2026-11-27: G6 in the scope; CON-002 and `out-of-scope.md` changed; FR-G-23 to FR-G-27 (local mode, the local server's protection, the computer's git, connections, a collection moved with its attachments), AC-G-23-1 to AC-G-27-1, UC-025, "Local mode" and "Connection" in the glossary; attachments carried by the move and so by the archive (task-75 in step 7), owner, 2026-11-27; approved by the owner 2026-11-27; `doclint.py trace` and `check` pass |
| 2 | — (a decision) | 2026-11-27: decision-31 accepted by the owner: Electron as the window, the unchanged server on the official Node 26 started as a child process on `127.0.0.1`, a secret per launch, one session partition per connection, electron-builder (NSIS, AppImage, unsigned, no automatic updates yet), Playwright's Electron support; measured first: Electron 45.4.1's Node 24.22.3 on BoringSSL throws "Argon2 algorithm not supported" |
| 3 | 2026-11-27: `packages/server/src/desktop.test.ts` 2 of 3 failing (`expected 200 to be 403`: another host answered; `HOMELAB_HOST=0.0.0.0` accepted in the desktop app); `packages/desktop/src/desktop.test.ts` failing (no window within 90 s: no shell) | 2026-11-27: both passing. The server's `HOMELAB_DESKTOP` (loopback host and public URL only, any other `Host` 403) and its orderly stop when its IPC channel closes; `packages/desktop` (Electron 45.4.1, its binary downloaded at first use and checked against its checksums, no install script): the server started with the Node beside it, the window opened on `127.0.0.1` with `persist:local`, context isolation and the sandbox, other addresses sent to the browser; driven by Playwright's Electron support: the window opens on the server, another `Host` refused, nothing answering on the computer's network address, the server gone once the app closes (AC-G-24-1 in part). Measured on the development workstation, three starts: the window loaded in 2.7 to 2.8 s; memory about 360 MB for Electron's processes and 280 MB for the server; Electron 358 MB and Node 99 MB on disk, before the server's dependencies and compression (step 8). Deviation, recorded: the window's secret and signing in without a page move to step 4 with local mode, which needs them; the shell signs in with local accounts until then |
| 4 | 2026-11-27: `packages/server/src/desktop.test.ts` 7 of 8 failing (`expected 401 to be 200`: no one signed in by the window's secret; `expected 401 to be 403`: another origin's read answered; the configuration refused without local accounts or a provider; no `/api/capabilities`; a git collection made with no git); `packages/desktop/src/desktop.test.ts` failing (the window closed at once: the server refused to start without the secret the app did not yet give) | 2026-11-27: both passing. `HOMELAB_DESKTOP_SECRET`, made by the app at each launch, in the server's environment and in a cookie with no date on the window's partition, compared in constant time, signs in the one person, made at the first start in the administrators' group with the computer's user name; no provider, local accounts or administrator group needed; another `Origin` refused, reads included; groups, roles for others, invitations, permissions, share links, access and sharing requests, the members' administration, emergency access and signing in and out refused with 403 `not-in-local-mode` (AC-G-23-2), a collection created with roles too; `GET /api/capabilities` `{local, git}` (with a session; 401 without; the matrix in the same test); a git collection without a usable git refused with 409 `git-missing` or `git-outdated`, nothing created, a database one made (AC-G-25-1 on the server); the server starts without git in the desktop app. The app's test: the window in with no sign-in (AC-G-23-1 in part), and after it closed the secret in no file of its profile (AC-G-24-1). Deviation, recorded: "not listed as fixed" is the version check (2.47.3 or later) until task-109 brings the distributions' list; the client still shows what local mode refuses until step 5 |
| 5 | 2026-11-28: `views/new-collection.test.tsx` 3 of 8 failing (a kind and "Who has access" offered alone; no word of git missing or too old); stories 5 of 27 failing (`account-menu` InLocalMode: public links, members and groups, personal collections, requests and signing out offered; `tokens` InLocalMode: no word that agents reach it only while the app is open; `credentials` InLocalMode: Share offered; `new-collection` LocalWithoutGit and LocalWithOldGit) | 2026-11-28: all passing, with axe. The client asks `GET /api/capabilities` once (`shell/capabilities.ts`, `useLocal`, `useTeam`); in local mode it hides the account menu's public links, members and groups, personal collections, requests, the approval switch and signing out; the emergency banner; a collection's people, invitations, leaving and request to share; a document's public link and permissions; mentions of others; sharing a git credential; it asks the server for invitations, sharing requests and the directory only where there is a team; the sidebar lists one "Collections"; a new collection has no kind or roles to choose and is made as git collections are; a git one asked for without a usable git says so, with git-scm.com to get or update it, the capabilities asked again when the dialog opens and after a refusal; the tokens page says agents reach the shown address only while the app is open; Italian for the three new texts. The app's test still passes with the built client; screenshots of the app checked. The catalogue republished (version 33). Seen and made a task, not this step's: the New collection dialog's field and button carry no styles, on main too (task-123, a bug); the home's welcome still speaks of personal and shared collections |
| 6 | 2026-11-28: `packages/desktop/src/desktop.test.ts` AC-G-26-1 failing (no Manage connections in any menu: no window opened in 30 s); `views/connections.stories.tsx` failing to load without its view | 2026-11-28: both passing, with axe. The app keeps its servers in `connections.json` (a name and an http or https origin each, checked when read), opens each in a window of its own with its own partition, brings an open one forward from the Connections menu (in Italian where the computer speaks it); the local server's page `/connections`, standing alone like the sign-in page, adds, renames, removes and opens them through a preload bridge the main process answers only for that window; a server's pages have no bridge, and may go where signing in takes them; removing one destroys its window, clears its partition's storage, cache and authentication, and its folder goes then or at the next start. The test: a stand-in server's cookie only in its own partition, none of it in this computer's; renamed; removed, its cookies and entry gone, its folder gone after a restart. Permissions: none but writing to the clipboard, for every window. Catalogue republished (version 34). Still open: the port agents use is fixed (41780), the setting FR-G-24 asks for comes before the exit (step 9) |
| 7 | 2026-11-28: `content/export-import.test.ts` AC-G-27-1 failing (`expected [] to deeply equal [ …(2) ]`: no attachment in the archive); `desktop.test.ts` (server) 2 failing (no `PUT /api/collections/{id}/moved`, 404); `packages/desktop` AC-G-27-1 failing (no move offered: "Sign in to Team first" never shown) | 2026-11-28: all passing. The collection archive carries the files and images its documents' texts hold, under `_attachments/<id>/<name>`, none they do not name; an import into another instance stores those it lacks under the same identifiers, their type found from their bytes, refers its documents to them, and keeps one already there; an attachment larger than the limit, or another file under `_attachments/`, refuses the archive whole (task-75's criteria). In local mode `PUT /api/collections/{id}/moved` archives the collection with the address it went to (migration 0049 `moved_to`), once, for who administers it, audited as `collection.move`; a shared collection archived is read-only too (`collectionOf` now reads it for both kinds). The connections page offers the move: a collection, a server, a collection there where the person may create documents, told first that history, comments and audit stay behind; the app asks the server with its own session, says to sign in there first when it answers 401, exports here, imports there, then marks it moved here; the collection's page and the Archive say where it went. Italian for every new text. Catalogue republished (version 35). Open: the link to where it went opens in the person's browser, not in the server's window |
