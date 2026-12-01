# Deployment

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

How the system runs at a team (decision-8). The [deployment guide](../../deploy/README.md) turns this into the
operator's steps.

```mermaid
flowchart LR
  internet["Members, viewers, agents, git hosts"] -->|"HTTPS"| proxy["Reverse proxy<br/>team's own (e.g. NetBird) or bundled Caddy"]
  proxy -->|"HTTP, one port"| app
  subgraph host["One host"]
    app["homelab<br/>container image, or Proxmox LXC with systemd"]
    vol[("Data directory<br/>SQLite, repositories, attachments, key")]
    bk[("Backup directory<br/>(mounted where backups are kept)")]
    app --- vol
    app --> bk
  end
  app -->|"OIDC"| idp["Identity provider"]
  app -->|"git over HTTPS/SSH"| remotes["Bound repositories"]
```

| Topic | How | Rests on |
|---|---|---|
| The data directory | Every collection's content and history (the database, the git repositories, the attachments) and, from S9, the key of the credentials (`credentials.key`, decision-28): the system's permissions do not reach a disk, so the server makes everything there its own user's only (`umask 077`) and closes the directory to others at start (AC-NFR-014-2); its backups are as sensitive. The server refuses to start without git 2.47.3 or later (decision-25) | NFR-014, decision-3, decision-25 |
| Ways to install | Container image (official Node LTS slim, git and SSH, non-root; `Dockerfile`), with a reference Compose file (`deploy/compose.yaml`, Caddy optional); or a Proxmox VE script that creates an unprivileged Debian LXC and installs a systemd service from the release archive | NFR-043, decision-8 |
| HTTPS | A reverse proxy in front: the team's own, or Caddy bundled as an option. The proxy forwards `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, passes WebSockets, does not buffer MCP events or exports, accepts 10 MB bodies and on the import address as large as the import size (`HOMELAB_IMPORT_LIMIT`, 500 MB by default), without timing out while one arrives (the bundled Caddy does both); its own sign-in is off for this service | NFR-010, decision-8, decision-19 |
| Settings | Environment variables (`_FILE` for secrets), checked at start: public URL, trusted proxies, OIDC issuer and client (or none), groups claim, local accounts on or off (at least one way of signing in, FR-A-02), administrator group (`HOMELAB_ADMIN_GROUP`, `HOMELAB_OIDC_ADMIN_GROUP` still read), limits, offline set, intervals, backup schedule and retention | NFR-040 |
| Resources | One CPU and 1 GB serve the reference load (CON-008), measured by `make measure` (S10 step 1). Searches run on worker threads, each with its own read-only connection to the database: one by default, never fewer; a server given more cores is given as many workers with `HOMELAB_SEARCH_WORKERS`, which is how five times the load is served (decision-32, NFR-004) | NFR-001 to NFR-004 |
| Health and logs | Liveness and readiness addresses; JSON log lines with the request ID on standard output | NFR-041, NFR-042 |
| Backups | Every `HOMELAB_BACKUP_HOURS` (24 by default; 0 for none) and on demand (`packages/server/src/storage/backup-command.ts`, beside the running server): one directory `homelab-<time>` in `HOMELAB_BACKUP_DIR` (the data directory's `backups` by default, `/backups` in the image, its own volume) holding the database through SQLite's online backup on the server's connection, a `git bundle --all` per repository, every other file of the data directory (attachments, logo, credentials' key, SSH hosts) and `manifest.json` with each file's SHA-256; written as `.partial` and renamed once whole; the newest `HOMELAB_BACKUP_KEEP` kept (7); each audited (`backup.make`, by `system`); restored on a clean server with the server stopped by `packages/server/src/storage/restore-command.ts <backup> [<data directory>]`: every file checked against the manifest first and nothing written if one differs, a data directory that already holds a database refused, each repository cloned from its bundle with no remote left, the database put in last | NFR-031 |
| Upgrades | Numbered migrations at start, each in its own transaction; when the release brings migrations to a database that already ran some, a backup is made first (`backed up before the upgrade: <name>` in the log); a database written by a newer release is refused at start, naming the migration it does not know; a backup from an earlier release, restored, is migrated at start as any upgrade is; on Proxmox the install script upgrades (after the first release) | NFR-032, NFR-043 |
| Durability | SQLite WAL, synchronous commits; changes confirmed after commit | NFR-030 |
| Stopping | On SIGTERM or SIGINT (a container's or a service's stop, Ctrl+C) the server takes no new connection, closes the real-time ones so that each open document is stored, versioned and committed as when its last participant leaves, waits for the commits queued, closes the database and exits, within 9 s, inside the 10 s a container stop allows (AC-NFR-030-2) | NFR-030, task-85 |
| Releases | Each release is a container image and an archive for the Proxmox script (Linux x86-64) | decision-8 |
| On a person's computer (S12) | The desktop app starts the same server with `HOMELAB_DESKTOP=true`: it must listen on the loopback address with a loopback public URL, and refuses every request whose `Host` is not that URL's or whose `Origin` is another's (403), so that a page reaching it by another name (DNS rebinding) or from another site gets nothing; `HOMELAB_DESKTOP_SECRET`, made by the app at each launch and given only in the server's environment and as a cookie with no date to its window, signs the one person in, made at the first start in the administrators' group with the computer's user name; no provider, no local accounts, no administrator group to set; git not needed to start, asked for when a git collection is made; its data in the app's folder; it stops in order when the app lets go of its IPC channel, as on SIGTERM, since a parent on Windows has no signal the server could catch. Installed by electron-builder's NSIS installer on Windows (for the account, its folder chosen) or run as an AppImage on Linux, unsigned, with no automatic update (`make desktop`, `make desktop-linux`, `packages/desktop/stage.ts`): beside Electron, the official Node 26 that built it, the server compiled to JavaScript with the workspace's own packages (Node strips types nowhere under `node_modules`) and its npm packages installed flat as the image installs them, better-sqlite3's prebuilt addon for that system only, the browser client and the command-line client; the app gives the server `NODE_ENV=production` and those clients' folders. Published by the owner on the repository's Releases page; the README says how to get it and what to know | decision-31, FR-G-24 |
