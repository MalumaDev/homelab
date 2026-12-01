# Installing homelab

How to install homelab on a server with Docker, keep it backed up, restore it and upgrade it. It is everything an
operator needs; nothing here assumes the source code. This folder is the release's `homelab-<version>-deploy.tar.gz`.

## 1. What you need

- A Linux server with **Docker** and **Docker Compose** (version 2): 1 CPU and 1 GB of memory serve a team of 20
  people, 5 at once; give it more cores and memory as the team grows (see *Growing*).
- A **name** for it, such as `kb.example.org`, pointing at the server, and ports 80 and 443 open, if you use the
  bundled Caddy for HTTPS. With your own reverse proxy instead, see *Behind your own reverse proxy*.
- A way to sign in: your team's **OIDC provider** (Keycloak, Authentik, Microsoft Entra ID, Google…), with a client
  for homelab, or **local accounts** that homelab keeps itself, or both.
- Storage **apart from the server's disk** for the backups: another disk or a network share.

## 2. Get the release

1. From the repository's **Releases** page, download `homelab-<version>-deploy.tar.gz` and `SHA256SUMS`.
2. Check the download, then unpack it:

   ```sh
   sha256sum --check --ignore-missing SHA256SUMS
   tar -xzf homelab-<version>-deploy.tar.gz
   cd homelab-<version>-deploy
   ```

The folder holds `compose.yaml` (the services; its `image:` line names the release's image, which Docker pulls),
`homelab.env.example` (the settings) and `Caddyfile` (the bundled reverse proxy).

## 3. Configure it

```sh
cp homelab.env.example homelab.env
chmod 600 homelab.env
```

Edit `homelab.env`; every setting is explained there. The ones you must set:

| Setting | What to put |
|---|---|
| `HOMELAB_PUBLIC_URL` | The address people open, `https://kb.example.org` |
| `HOMELAB_OIDC_ISSUER`, `HOMELAB_OIDC_CLIENT_ID`, `HOMELAB_OIDC_CLIENT_SECRET` | Your provider's issuer and the client you made for homelab, its redirect address `https://kb.example.org/auth/callback`; all three, or none of them |
| `HOMELAB_LOCAL_ACCOUNTS` | `true` for accounts homelab keeps; needed when there is no provider |
| `HOMELAB_ADMIN_GROUP` | The group whose members administer homelab: a group of your provider, and with local accounts the first administrator's |
| `HOMELAB_TRUSTED_PROXIES` | Leave `172.30.0.10` with the bundled Caddy; your proxy's address otherwise |

With the bundled Caddy, name the server for it in a file `.env` beside `compose.yaml`, which Docker Compose reads
for every command (`homelab.env` holds the client secret and stays the server's alone):

```sh
echo 'HOMELAB_DOMAIN=kb.example.org' > .env
```

A secret may come from a file instead: `HOMELAB_OIDC_CLIENT_SECRET_FILE=/run/secrets/oidc`. homelab checks every
setting at start and refuses to start on one that is wrong, naming it.

Point the backups at their storage: in `compose.yaml`, replace the `homelab-backups` volume with your disk or share,
for example `- /mnt/backups/homelab:/backups`, and give that folder to the container's user (`chown 1000:1000`).

## 4. Start it

With the bundled Caddy, which gets the HTTPS certificate for your name by itself:

```sh
docker compose --profile caddy up -d
docker compose ps
```

Both services are `running`, homelab `healthy` within a minute. Open `https://kb.example.org`.

**The first administrator**

- With an **OIDC provider**: sign in as a member of `HOMELAB_ADMIN_GROUP`; you are an administrator.
- With **local accounts**: homelab writes a one-time code in its log at the first start.

  ```sh
  docker compose logs homelab | grep setup
  ```

  Open `https://kb.example.org/setup`, enter the code, and choose the administrator's username, name and password.
  The administrator then makes the other accounts in *Administration*.

### Behind your own reverse proxy

Start homelab alone (`docker compose up -d`, without the profile, and with no `.env` needed) and give it a port your proxy reaches, adding to
the `homelab` service in `compose.yaml`:

```yaml
    ports:
      - '127.0.0.1:8080:8080'
```

Your proxy must: serve HTTPS at `HOMELAB_PUBLIC_URL` and forward to `http://127.0.0.1:8080`; pass `Host`,
`X-Forwarded-For` and `X-Forwarded-Proto`; pass WebSockets (`/api/collab`); accept bodies of 10 MB, and of
`HOMELAB_IMPORT_LIMIT` (500 MB) on `/api/collections/<id>/import`; not buffer responses. Set
`HOMELAB_TRUSTED_PROXIES` to the address the proxy connects from: homelab ignores forwarded headers from any other.
The bundled `Caddyfile` is a working example.

## 5. Check it

```sh
curl -s https://kb.example.org/health/ready
```

answers `{"status":"ready","checks":{"database":"ok","dataDirectory":"ok"}}`. The logs are JSON lines:
`docker compose logs -f homelab`.

## 6. Backups

homelab backs itself up **every day** into `/backups`, keeping the **seven** newest; each is a folder
`homelab-<date and time>` holding the database, a bundle of each git repository, the attachments and the other data,
and `manifest.json` with every file's SHA-256. `HOMELAB_BACKUP_HOURS` changes how often (`0` turns them off, when you
back up otherwise) and `HOMELAB_BACKUP_KEEP` how many are kept.

One now, while homelab runs:

```sh
docker compose exec homelab node packages/server/src/storage/backup-command.ts
```

It prints the backup's name. Each backup also appears in *Administration → Audit* as the system's.

Copy the backups off the server too, if their storage is not already elsewhere.

## 7. Restore

On a clean server, or after losing the data volume, from one backup folder:

1. Install as in sections 2 to 3, with the same `homelab.env` and the backups' storage mounted at `/backups`; do not
   start it.
2. Restore into the empty data volume:

   ```sh
   docker compose run --rm --no-deps homelab node packages/server/src/storage/restore-command.ts /backups/homelab-<date and time>
   ```

   It checks every file against the backup's manifest first, and writes nothing if one differs or is missing; it
   refuses a data volume that already holds a workspace.
3. Start it as in section 4.

A backup made by an earlier release is restored the same way: the release you start migrates it, as an upgrade does.

## 8. Upgrade

1. Download the new release's `homelab-<version>-deploy.tar.gz`, check and unpack it as in section 2, and copy your
   `homelab.env` and your `compose.yaml` changes into it (or change only the `image:` line of yours to the new
   version).
2. Pull and restart:

   ```sh
   docker compose pull homelab
   docker compose --profile caddy up -d
   ```

When the new release changes the database, homelab first makes a backup (`backed up before the upgrade:
homelab-<date and time>` in its log) and then migrates. To go back, put the previous version's `image:` line back
and restore that backup as in section 7, into an emptied data volume. A release refuses to start on a database
written by a newer release, naming it.

## 9. Growing

At five times the reference load (100 people, 25 at once), give the server 4 CPUs and 4 GB, and as many search
workers as cores: `HOMELAB_SEARCH_WORKERS=4` in `homelab.env`. Nothing else changes.

## 10. When something is wrong

- **It does not start**: `docker compose logs homelab` names the setting that is missing or wrong, or says that the
  database was written by a newer release.
- **Sign-in fails**: check the provider's redirect address (`<public URL>/auth/callback`), the client's secret, and
  that the clock of the server is right.
- **Real-time editing does not connect**: the proxy must pass WebSockets.
- **Large imports fail**: the proxy's body size on the import address.
