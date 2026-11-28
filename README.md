# homelab

A self-hosted knowledge base: a team writes, organises, discusses and searches nested documents, with access by
group and version history ([vision](docs/requirements/vision.md)). It runs on a server
([deployment](docs/architecture/deployment.md)), and as a desktop app on one person's computer.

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

To build it yourself: `make desktop` (Windows, into `packages/desktop/release`, then installed, started and removed
once as a check) or `make desktop-linux` (Linux, in a container; needs Docker).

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

## For contributors

How the work is governed: [AGENTS.md](AGENTS.md). The map of every document: [docs/README.md](docs/README.md).
