# S10: the first release

Status: **Approved by the owner 2026-11-28** with its six proposals, the second as the owner changed it (the image in the registry, the other files on the Releases page, nothing published before the owner has tried the release). Decision: decision-8 (deployment: one container behind a
reverse proxy, built-in scheduled backups, migrations at start, the Proxmox VE installation). Task: task-129 (subtasks task-129.1 to task-129.9).

The slice that makes homelab something an operator installs, backs up, restores and upgrades by following the
deployment guide alone ([implementation-plan.md](implementation-plan.md), S10): the container image or a Debian LXC on
Proxmox VE, behind the operator's reverse proxy or the bundled Caddy, with any standards-compliant OIDC provider or
local accounts. It measures the performance targets at the reference load and at five times it, and ends with the
release checklist, the exit artifact of G7 (AGENTS.md §5): crossing G6 and G7 is the owner's word, asked when the
slice closes.

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md); how tests are written: [`testing.md`](../engineering/testing.md).

## What it builds on

- **Already there:** the container image and its compose files with the bundled Caddy (`deploy/`, task-70.15), the
  image's end-to-end run (`make e2e-image`), the server's tests on Linux (`make linux-tests`), migrations at start
  with no backup before them (decision-8 point 6 leaves the backup to S10), every setting checked at start (NFR-040),
  the end-to-end tests on every browser and size (NFR-050's scenarios run on Chromium, Firefox and WebKit, desktop
  and 360 px, at each gate).
- **Not there yet:** backups and restore; the backup before migrations and the refusal of a database newer than the
  release; a numbered release with its artifacts; the Proxmox install script; the reverse proxies' checks; a second
  OIDC provider; the load tests; the deployment guide as one document an operator follows; the release checklist.

## What the owner decided

| Question | Proposal | What it changes |
|---|---|---|
| Proxmox VE for AC-NFR-043-1 | **Tested on a Proxmox VE host of the owner's**, the script run from its shell with default answers, then run again after a second release; until then the script's inside part is tested here in a Debian container (the same install and service, no host part) | Step 5's verification; without a host, AC-NFR-043-1 stays open as a task |
| Where releases go | **The image in the GitHub Container Registry, every other file on the repository's Releases page** (owner, 2026-11-28): `make release` tags the image with the version and builds into a folder the release archive the Proxmox script downloads, the desktop installers, checksums and the notes. Nothing is published until the owner has tried the release: then the owner publishes the folder, and the image is pushed to the registry on their word | Step 4; the Proxmox script and the guide download from the Releases page's latest release and pull the image from the registry |
| Reverse proxies for AC-NFR-040-2 | **nginx, Traefik and the bundled Caddy checked here in containers** (`make e2e-image` against each); **NetBird's** only documented, and checked by the owner on their NetBird | Step 6; NetBird's row checked by hand |
| The second OIDC provider for AC-A-02-1 | **Keycloak and Authentik**, each in a container, the release suite signing in through each in turn with no code change | Step 7; a small decision |
| The load tests | **A Node script of our own** (`packages/server/measure/`, beside the earlier measures), opening documents, searching and editing in real time at the reference load (CON-008: 20 people, 5 at once, with agents) and at five times it, reporting the 95th percentile; a small decision rather than a load-testing tool | Step 1; a small decision (decision-12 leaves it to S10) |
| The first version number | **0.1.0** (the packages' version today), the release notes calling it the first release | Step 4 |

## Criteria

NFR-001, NFR-003 and NFR-004 measured (AC-NFR-001-1, AC-NFR-003-1, AC-NFR-004-1; AC-NFR-002-1 already passes);
NFR-031 (AC-NFR-031-1, AC-NFR-031-2), NFR-032 (AC-NFR-032-1), NFR-043 (AC-NFR-043-1, AC-NFR-043-2), NFR-050
(AC-NFR-050-1, in the gate already); AC-NFR-040-2; AC-A-02-1, the release suite (testing.md §2).

**Exit:** an operator who knows neither the code nor this repository installs the first release with the container
image behind their reverse proxy, and again on Proxmox VE with the script, by the deployment guide alone; signs in
through their OIDC provider; a scheduled backup is made each day; the workspace is restored on a clean server within
the hour; the next release is installed over it and everything is still there; the performance targets hold at the
reference load and at five times it with more resources; the release checklist is filled and every item is checked.

## Steps

| # | Step | Criteria | Decision | Verification |
|---|---|---|---|---|
| 1 | **Load measured**: the load script, the reference load and five times it, on the image with set resources; what misses its target becomes a task before the release | AC-NFR-001-1, AC-NFR-003-1, AC-NFR-004-1 | the load tests' (small) | The measures recorded in the plan's evidence |
| 2 | **Backups**: scheduled (daily by default, a setting, off allowed) and on demand; the SQLite online backup, a bundle per git repository, the attachments, a manifest with checksums; a kept number of backups in a set directory; audited | AC-NFR-031-2 | decision-8 point 6 | Server tests with the clock set |
| 3 | **Restore and upgrade**: the restore command rebuilding a data directory from a backup on a clean server; the backup before migrations at start; a database newer than the release refused at start | AC-NFR-031-1, AC-NFR-032-1 | decision-8 point 6 | The restore timed in the image; the upgrade from the previous build's data kept whole |
| 4 | **The release built**: `make release` with the version: the image tagged for the registry, and one folder for the Releases page with the archive the Proxmox script installs, the desktop installers, checksums and the notes; nothing published | — | — | Built twice from the same commit, the same checksums |
| 5 | **Proxmox VE**: the host script creating an unprivileged Debian LXC, the inside script installing Node, git, an SSH client, the release and a systemd service, and upgrading on a second run | AC-NFR-043-1, AC-NFR-043-2 | decision-8 point 7 | Inside part in a Debian container here; the whole on the owner's host |
| 6 | **Behind a reverse proxy**: nginx, Traefik and Caddy configured as the guide says, each checked by the image's end-to-end tests with a 10 MB attachment, real time, a share link and an agent; a forwarded header from an untrusted address ignored | AC-NFR-040-2 | — | `make e2e-image` against each; NetBird by the owner |
| 7 | **The release suite**: Keycloak and Authentik in turn, the main scenarios signing in through each | AC-A-02-1 | the second provider's (small) | The release suite run |
| 8 | **The deployment guide and the release checklist**: one document from nothing to running, backed up, restored, upgraded, for both ways; the checklist of G7 | — | — | Followed once by hand, start to end, on a clean machine |
| 9 | **Closure**: the exit; S10 closed; the gates G6 and G7 put to the owner | The exit's criteria | — | `make verify`, the release suite, the checklist |

## Evidence

| Step | RED | GREEN |
|---|---|---|
