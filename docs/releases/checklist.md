# The release checklist

The exit artifact of G7 (AGENTS.md §5): every item checked, with its evidence, before a release is published. A
release's filled copy is in its notes' folder, `docs/releases/<version>-checklist.md`; this file is the list.

## The code

- [ ] `make verify` passes on the release's commit (the gate: documents, lint, types, tests, the end-to-end tests on
      every browser and size, `pnpm audit` with no high or critical advisory).
- [ ] `make linux-tests` passes: the server's tests on Linux in the image's Node, those Windows skips included.
- [ ] `make e2e-image` passes: the end-to-end tests against the release image behind the bundled Caddy.
- [ ] No release-age exception older than seven days is left in `pnpm-workspace.yaml` (decision-9 point 4).
- [ ] The packages' version is the release's (`packages/*/package.json`), and `docs/releases/<version>.md` exists.

## The measures

- [ ] `make measure`: every target met at the reference load (1 CPU, 1 GB) and at five times it (4 CPUs, 4 GB, four
      search workers), the results recorded.

## The release built

- [ ] `make release IMAGE=<registry path>`: `release/<version>` holds both installers, the deployment archive, the
      notes and `SHA256SUMS`; the image `IMAGE:<version>` is tagged.
- [ ] The deployment archive's `compose.yaml` names `IMAGE:<version>`.
- [ ] Each desktop installer installed, started and removed (`make desktop`, `make desktop-linux` within
      `make release`).

## Installed by the guide

- [ ] The deployment guide (`deploy/README.md`) followed from the deployment archive on a clean machine, start to end:
      configured, started, the first administrator made, ready, a backup made by hand, the data volume lost, restored,
      started again, signed in.
- [ ] The previous release's data upgraded by the new release: backed up first, every piece of data still there (on
      the first release: the upgrade test, AC-NFR-032-1).

## Published (the owner)

- [ ] The image pushed to the registry as `IMAGE:<version>`.
- [ ] `release/<version>` published as the version's release on the repository's Releases page, its notes as the
      release's text.
- [ ] The release's plan closed (AGENTS.md §12.2) with the release named on its `Status:` line.
