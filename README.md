# homelab

> [!WARNING]
> **homelab is a very early alpha.** It works, but it has had little use outside its own tests: expect bugs, missing
> pieces and changes that break things between versions, including the way data is stored. Do not keep anything in
> it you cannot afford to lose; back it up often, and try it on a test server before trusting it with your team's
> knowledge.

A self-hosted knowledge base for a team. Members write, organise, discuss and search nested documents, together and
in real time, with access by group and a full version history. Documents can live as plain Markdown files in a git
repository the team controls. homelab runs on your own server, or as a desktop app on one person's computer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/document-dark.png">
  <img alt="A document open in homelab: the collections in the sidebar, a runbook with headings and lists, and the document's actions beside its title" src="docs/images/document-light.png">
</picture>

> **Status: first release in preparation (0.1.0).** The installers, the deployment archive and the image are built
> by `make release`, but nothing is published yet. Until the first release is on the **Releases** page, build
> homelab from source (see [Building from source](#building-from-source)).

## What it does

- **Documents in collections**, nested as deeply as needed, written in a rich-text editor: headings, lists, tasks,
  tables, code, callouts, images, files, emoji, links to other documents and mentions of people.
- **Writing together**: several people edit the same document at once and see each other's cursors.
- **Access by group**: each collection gives groups and members read, write or administration rights. Personal
  collections are private to their owner and the people they invite.
- **History**: every change is kept and can be compared with any earlier version and restored. An audit records
  who did what.
- **Comments, mentions and notifications**, pinned documents and a home page with what was viewed and changed last.
- **Search** across everything the member may read, in English and Italian, and a command palette (`Ctrl K`).
- **Git**: a collection can be stored as Markdown in a git repository, every version a commit, or kept in sync with
  a remote repository (GitHub, GitLab, Gitea…) over HTTPS or SSH, changes from outside merged in.
- **Agents**: AI agents such as Claude Code read and edit documents through an MCP server or a small command-line
  client, with a personal token, and their edits and comments are shown as theirs.
- **Sign-in** with your team's OIDC provider (Keycloak, Authentik, Microsoft Entra ID, Google…), with local accounts
  that homelab keeps itself, or both.
- **Sharing outside the team** through public read-only links, **export** of a collection as an archive and of a
  document as HTML or PDF, **import** of an archive.
- **Backups** on a schedule, checked restores, and a backup before every upgrade.
- An interface in **English and Italian**, light and dark, keyboard accessible (WCAG 2.2 AA).

## Running it on a server

homelab ships as a Docker image with a Compose file and an optional Caddy reverse proxy for HTTPS. One CPU and 1 GB
of memory serve a team of 20 people, 5 of them at once.

The deployment guide, [deploy/README.md](deploy/README.md), covers everything an operator needs: configuration,
sign-in, starting, checking, backups, restoring, upgrading and growing.

## The desktop app

The app runs homelab on your computer with no server and no sign-in: you are its only member. It also opens your
team's servers, each in a window of its own with its own sign-in, and moves a collection you made on your computer
onto one of them.

### Getting it

Download it from the repository's **Releases** page:

- **Windows**: `homelab Setup <version>.exe`. Run it and choose where to install it; it installs for your account
  only.
- **Linux**: `homelab-<version>.AppImage`. Make it executable (`chmod +x homelab-*.AppImage`) and run it.
- **macOS**: not yet; it is built, but untested until a Mac is at hand.

The app is **not signed** yet. Windows SmartScreen warns about an unknown publisher: choose *More info*, then *Run
anyway*. Download it only from the Releases page.

### What to know

- **Your data stays on your computer**, in the app's folder of your user account, **not encrypted** by the app. The
  app has no lock of its own: whoever can open your account can read the files. Turn on your system's disk
  encryption: BitLocker on Windows, FileVault on macOS, LUKS on Linux, and lock your computer when you leave it.
- **On your own**, there are no groups, sharing, invitations or administration of members: those belong to a team's
  server.
- **Git collections** use the git installed on your computer; the app ships none. When you make one, the app tells
  you if git is missing or too old, and where to get it ([git-scm.com](https://git-scm.com/downloads)).
- **Agents** on the same computer reach the app with a personal token, at the address the tokens page shows, only
  while the app is open.
- **Servers**: add them from *Connections → Manage connections…*. Removing one removes everything the app kept for
  it, its sign-in included; nothing changes on the server.
- **Moving a collection onto a server** takes its documents, their tree, tags, files and images; their history,
  comments and audit stay on your computer, and the collection there becomes read-only, with a link to where it
  went.
- **Updates**: the app does not update itself yet; download the new release and install it over the old one.

## Agents

Each member creates personal tokens from the account menu (*Your agent tokens*), choosing what each may do. An agent
then reaches homelab in one of two ways:

- the **MCP server** at `/mcp`, for any MCP client;
- the **command-line client** `homelab.mjs` with its skill, served by homelab itself at `/agents/homelab.mjs` and
  `/agents/SKILL.md`, for coding agents with a shell, which spends fewer tokens.

The API is described by the OpenAPI document at `/api/openapi.json`.

## Building from source

You need **Node 26** and **pnpm 12** (`corepack enable` picks the version the repository names), **git**, **GNU
make** and **Python 3**; **Docker** for the image, the Linux tests and the Linux desktop app.

```sh
pnpm install
make help            # every target, one line each
make verify-fast     # documents, type check, lint, format, unit and integration tests
make verify          # the full gate: also the build and the end-to-end tests on three browsers
make release IMAGE=<registry>/homelab   # release/<version>: installers, deployment archive, checksums; nothing published
```

For local development, run the identity provider with synthetic accounts, the server and the client, each in its own
terminal:

```sh
pnpm --filter @homelab/server run dev:idp
pnpm --filter @homelab/server run dev:server
pnpm --filter @homelab/client exec vite
```

then open the address Vite prints and sign in as one of the synthetic accounts.

The code is a pnpm workspace:

| Package | What it is |
|---|---|
| [`packages/server`](packages/server) | The server: HTTP API, real time, git, search, MCP, backups |
| [`packages/client`](packages/client) | The web interface |
| [`packages/contract`](packages/contract) | The types and schemas the server and the client share |
| [`packages/editor-schema`](packages/editor-schema) | The editor's document model, Markdown conversion and rendering |
| [`packages/cli`](packages/cli) | The command-line client for agents |
| [`packages/desktop`](packages/desktop) | The desktop app |

## Documents

How the project is built and why is written down in the repository:

- [docs/README.md](docs/README.md): the map of every document (requirements, architecture, decisions, plans).
- [AGENTS.md](AGENTS.md): how the work is governed, for people and AI agents alike.
- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md): who the product is for and its visual system.

## Third-party material

Search stems words with [Snowball](https://snowballstem.org/)'s stemmers, kept in
[packages/server/src/search/snowball](packages/server/src/search/snowball) under their BSD licence. Emoji are drawn
by [Twemoji](https://github.com/jdecked/twemoji) (graphics under CC-BY 4.0), as the *About* page states. Every other
dependency is listed in the `package.json` files.

## Licence

homelab is dual-licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE), at your option. Unless you say
otherwise, any contribution you submit for inclusion is dual-licensed the same way, with no additional terms.
