# S10: the first release

Status: **Approved by the owner 2026-11-28** with its six proposals, the second as the owner changed it (the image in the registry, the other files on the Releases page, nothing published before the owner has tried the release). Steps 5, 6 and 7 left out of the first release (owner, 2026-12-01): the Proxmox VE scripts, the reverse proxies beyond the bundled Caddy and the second OIDC provider follow it, in task-129.5 to task-129.7. Decision: decision-8 (deployment: one container behind a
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
NFR-031 (AC-NFR-031-1, AC-NFR-031-2), NFR-032 (AC-NFR-032-1), NFR-050 (AC-NFR-050-1, in the gate already). After the
first release (owner, 2026-12-01): NFR-043 (AC-NFR-043-1, AC-NFR-043-2), AC-NFR-040-2, AC-A-02-1.

**Exit:** an operator who knows neither the code nor this repository installs the first release with the container
image behind the bundled Caddy, by the deployment guide alone; signs in through their OIDC provider or with local
accounts; a scheduled backup is made each day; the workspace is restored on a clean server within
the hour; the next release is installed over it and everything is still there; the performance targets hold at the
reference load and at five times it with more resources; the release checklist is filled and every item is checked.

## Steps

| # | Step | Criteria | Decision | Verification |
|---|---|---|---|---|
| 1 | **Load measured**: the load script, the reference load and five times it, on the image with set resources; what misses its target becomes a task before the release | AC-NFR-001-1, AC-NFR-003-1, AC-NFR-004-1 | the load tests' (small) | The measures recorded in the plan's evidence |
| 2 | **Backups**: scheduled (daily by default, a setting, off allowed) and on demand; the SQLite online backup, a bundle per git repository, the attachments, a manifest with checksums; a kept number of backups in a set directory; audited | AC-NFR-031-2 | decision-8 point 6 | Server tests with the clock set |
| 3 | **Restore and upgrade**: the restore command rebuilding a data directory from a backup on a clean server; the backup before migrations at start; a database newer than the release refused at start | AC-NFR-031-1, AC-NFR-032-1 | decision-8 point 6 | The restore timed in the image; the upgrade from the previous build's data kept whole |
| 4 | **The release built**: `make release` with the version: the image tagged for the registry, and one folder for the Releases page with the desktop installers, checksums and the notes (the archive the Proxmox script installs comes with step 5); nothing published | — | — | Built twice from the same commit, the same checksums |
| 5 | **After the first release** (owner, 2026-12-01). **Proxmox VE**: the host script creating an unprivileged Debian LXC, the inside script installing Node, git, an SSH client, the release and a systemd service, and upgrading on a second run | AC-NFR-043-1, AC-NFR-043-2 | decision-8 point 7 | Inside part in a Debian container here; the whole on the owner's host |
| 6 | **After the first release** (owner, 2026-12-01). **Behind a reverse proxy**: nginx, Traefik and Caddy configured as the guide says, each checked by the image's end-to-end tests with a 10 MB attachment, real time, a share link and an agent; a forwarded header from an untrusted address ignored | AC-NFR-040-2 | — | `make e2e-image` against each; NetBird by the owner |
| 7 | **After the first release** (owner, 2026-12-01). **The release suite**: Keycloak and Authentik in turn, the main scenarios signing in through each | AC-A-02-1 | the second provider's (small) | The release suite run |
| 8 | **The deployment guide and the release checklist**: one document from nothing to running, backed up, restored, upgraded, with the container image; the checklist of G7 | — | — | Followed once by hand, start to end, on a clean machine |
| 9 | **Closure**: the exit; S10 closed; the gates G6 and G7 put to the owner | The exit's criteria | — | `make verify`, the release suite, the checklist |

## Evidence

| Step | RED | GREEN |
|---|---|---|
| 1 | 2026-11-28: `make measure` first run in the server's process with 1 CPU and 1 GB: search p95 1,298 ms, real time max 2,442 ms, the test's own clients spending the CPU they measured, and the worker killed at the memory limit; then, the release image started on seeded data with the load from outside (owner's choice), the image did not start at all (`ERR_MODULE_NOT_FOUND`: `@homelab/editor-schema` never copied since 2026-10-12, L-034); once fixed, at the reference load every target met, at five times (4 CPUs, 4 GB) search p95 5,120 ms, max 36 s, one core of four used. On the way: `search-index.test.ts` 'many documents marked at once leave room for requests' failing (`expected true to be false`): 10,000 documents marked at once held every request for 47 s; `search-pool.test.ts` failing (`the search worker stopped (1)`): a stopped worker's late exit failed its replacement's searches | 2026-11-29: `make measure` (ten minutes each, the release image, the load from `packages/server/measure/load.ts` on the data `measure/seed.ts` wrote). Reference load, 1 CPU, 1 GB, one search worker: a document opened p95 119 ms (42,315), a search p95 108 ms (41,117), every real-time change within 43 ms (185,040), the server at 308 MB. Five times, 4 CPUs, 4 GB, four workers (`HOMELAB_SEARCH_WORKERS`): opened p95 820 ms (42,651), searched p95 448 ms, max 766 ms (51,843), real time p95 22 ms, slowest 147 ms (920,232), the server at 907 MB. Search made about four times cheaper first (option A, the owner's choice): migration 0050's covering indexes, `PRAGMA optimize` at open, the words matched through the index's row keys, stems cached; then searches on worker threads, one by default, never fewer (decision-32, accepted by the owner 2026-11-29). The indexer gives requests their turn between documents. task-130 opened (real-time tickets limited per address). `make verify` passes (the commit's gate) |
| 2 | 2026-12-01: `packages/server/src/storage/backup.test.ts` failing before the backup module existed (`Cannot find module './storage/backup.ts'`); the command, first run on a data directory where the server had never started, made an empty database and failed on the audit (`no such table: audit`) | 2026-12-01: backups every `HOMELAB_BACKUP_HOURS` (24; 0 for none) and by hand (`packages/server/src/storage/backup-command.ts`, refusing a data directory with no database): a directory `homelab-<time>` in `HOMELAB_BACKUP_DIR` (`/backups` in the image, its own volume) with the database through the online backup on the server's own connection, a `git bundle --all` per repository, every other file of the data directory, and `manifest.json` with each file's SHA-256; written as `.partial` and renamed once whole; the newest `HOMELAB_BACKUP_KEEP` (7) kept; audited `backup.make` by the system, shown as such on the audit page. AC-NFR-031-2 passes: one a day by default, four every 6 hours, none when off and one by hand still; a bundle verified by git, the copied database opened. `make verify` passes (the commit's gate) |
| 3 | 2026-12-01: `packages/server/src/storage/restore.test.ts` failing before `restore.ts` existed; then twice for the test's own reasons: the restored repository's commit compared with the original's, which the server had moved on since the backup (now: the restored commit is one of the original's), and a database the test left open that Windows would not let go | 2026-12-01: `packages/server/src/storage/restore-command.ts <backup> [<data directory>]` rebuilds a data directory with the server stopped: every file checked against the manifest first and nothing written when one differs, a directory that already holds a database refused, each repository cloned from its bundle with no remote left, the database put in last. AC-NFR-031-1 passes: a workspace with documents in both storages, a comment, an attachment, the audit and a binding restored whole into a clean directory. In the release image: a backup of 10,000 documents (130 MB) made beside the data by `backup-command.ts`, restored on a clean volume in 2 s, the server ready on it, 10,005 documents and 20 members there, a search answered. At start, a release that brings migrations to a database that already ran some backs it up first (`backed up before the upgrade`), and a database written by a newer release is refused with its message; AC-NFR-032-1 passes: a workspace at the previous release's migrations, backed up and upgraded, every row still there. `make verify` passes (the commit's gate) |
| 4 | 2026-12-01: built twice from the same commit, the installers and the image differed while the deployment archive and the notes did not: each installer and the image record their build time; and the image's build took in the desktop installers (`packages/desktop/release`, 360 MB) with the rest of `packages` | 2026-12-01: `make release` builds and checks both installers, tags the image `IMAGE:<version>` (`homelab:0.1.0`; `IMAGE` the registry's path, chosen when the owner publishes it), and writes `release/0.1.0`: `homelab Setup 0.1.0.exe` (166 MB), `homelab-0.1.0.AppImage` (193 MB), `homelab-0.1.0-deploy.tar.gz` (the Compose file naming the image, `homelab.env.example`, the Caddyfile), `RELEASE-NOTES.md` from `docs/releases/0.1.0.md`, and `SHA256SUMS`; nothing published. The deployment archive and the notes are the same bytes from the same commit; the installers and the image are not yet, a deviation from this step's verification recorded as task-132, `SHA256SUMS` naming what is published. `.dockerignore` leaves the desktop's and the release's outputs out of the image's build (24 s once cached). `make verify` passes (the commit's gate) |
