---
id: decision-16
title: 'Package manager: pnpm 12 instead of pnpm 11'
date: '2026-10-05 14:10'
status: accepted
---
## Context

decision-9 (accepted 2026-10-03) chose pnpm 11. The risk check of the G4 to G5 gate (task-49,
`docs/plans/implementation-plan.md`, Risks) found that pnpm 12 had been released on 2026-08-26 and is
now the registry's `latest`; decision-9 did not weigh it (lesson L-006). S1 has not started, so the
package manager can change at no cost. This decision replaces decision-9 point 2 only; its other points
(Node 26, exact versions, supply-chain settings, audit) stay.

### Findings at primary sources (2026-10-05)

1. **pnpm 12 is a rewrite in Rust** (pnpm 12.0 release notes), shipped as native executables for Linux
   (glibc and musl), macOS and Windows on x64 and arm64, among others (`npm view pnpm@12.9.1
   optionalDependencies`). It promises pnpm 11's commands, flags, settings and lockfile format;
   existing lockfiles install with `--frozen-lockfile`, after a one-time lockfile diff where peers are
   re-resolved.
2. **Documented differences** (pnpm, "What's different in pnpm 12"): canonical breaking of dependency
   cycles, so lockfiles are byte-identical across repeated installs; git dependencies on known hosts
   recorded as HTTPS URLs; `engineStrict` also checks packages under optional subtrees;
   `--frozen-lockfile false` and `--resolution-only` rejected; global `node`, `deno` and `bun` follow the
   project's pins.
3. **Settings are checked**: an unknown setting in `pnpm-workspace.yaml` is reported instead of ignored
   (12.0.0 release notes), so a misspelt `minimumReleaseAge` cannot silently switch a safety setting off.
4. **The safety settings of decision-9 exist in pnpm 12**: `minimumReleaseAge` and its exclusions,
   `allowBuilds`, `strictDepBuilds`, `blockExoticSubdeps`, `trustPolicy`, `engineStrict`
   (pnpm.io/settings).
5. **Maturity**: 12.0.0 to 12.9.1 in six weeks; about 135 issues mention pnpm 12 regressions since its
   release, closed as found. Most concern features we do not use (global tarball installs, `deploy`,
   `dedupe`); one did concern us: `--config.<setting>` flags silently ignored for 79 settings, fixed in
   September. Weekly downloads: pnpm 11 about 93 million, pnpm 12 about 36 million.
6. **pnpm 11 is maintained**: 11.28.4 on 2026-10-03; no end date is published.
7. **No install script is needed at first**: `better-sqlite3` 13 ships its prebuilt binaries in the
   package with no install script; `vite` 8, `rolldown`, `lightningcss`, `oxlint` and Playwright have
   none either. `allowBuilds` starts empty, and each entry added later is named in its change.

### Options

| Option | For | Against |
|---|---|---|
| **pnpm 12** | The current line; unknown settings refused (finding 3); deterministic lockfiles (finding 2); the same safety settings (finding 4) | Six weeks old, a rewrite, still fixing regressions (finding 5) |
| pnpm 11 | Mature, maintained (finding 6) | Older line with no published end date; a misspelt setting passes silently |

Going back from 12 to 11 is cheap: the lockfile format and the settings are the same (finding 1).

## Decision

Accepted by the owner on 2026-10-05:

1. **pnpm 12**, pinned by the `packageManager` field and installed explicitly (no Corepack), replaces
   decision-9 point 2. decision-9's other points stay as accepted.
2. The pinned pnpm release is at least 7 days old, like every dependency (decision-9 point 4).
3. `allowBuilds` starts empty (finding 7).
4. **Fallback**: if a pnpm 12 defect blocks a step and no fixed release is at least 7 days old, the
   step pins the latest pnpm 11 instead, records why in the plan, and moving back to 12 is its own
   change.

## Consequences

- S1 step 1 sets `packageManager` to a pnpm 12 release and checks it, with the Node check of decision-9.
- decision-9 becomes *superseded in part by decision-16* (point 2) when this one is accepted.
- The stemmer decision of S6 becomes decision 17.
- Not chosen: staying on pnpm 11 (an older line chosen without weighing 12).

Sources (2026-10-05, primary): npm registry (`npm view pnpm` dist-tags, time, optionalDependencies; npm
download counts by version, api.npmjs.org/versions/pnpm/last-week); pnpm 12.0 release notes
(pnpm.io/blog/releases/12.0, github.com/pnpm/pnpm/releases/tag/v12.0.0); What's different in pnpm 12
(pnpm.io/blog/whats-different-in-pnpm-12); pnpm settings (pnpm.io/settings); pnpm issues since
2026-08-25 (github.com/pnpm/pnpm/issues, search "pnpm 12" regression); `npm view` of the install scripts
of better-sqlite3, vite, rolldown, lightningcss, oxlint, playwright.
