---
id: decision-9
title: 'Toolchain: Node.js 26 LTS, pnpm 11, exact pins and supply-chain defaults'
date: '2026-10-03 20:38'
status: superseded in part by decision-16 (point 2, pnpm 12)
---
## Context

G4 small decision 9 (`.agent/decisions-pending.md`), needed by S1. decision-1 chose TypeScript on
"the current long-term-support release" of Node.js; this decision names it, and the package manager.
`docs/engineering/frontend.md` §5 asks for exact versions, one upgrade per change, a vulnerability
check in `make verify`; §8 leaves pinned versions and package-manager safety settings to a small
decision.

### Findings at primary sources (2026-10-03)

1. **Node.js releases** (official schedule): 22 is maintenance LTS until 2027-04-30; **24** is active
   LTS until 2026-10-20, then maintenance until 2028-04-30; **26** is current and becomes **active LTS
   on 2026-10-28**, maintenance from 2027-10-20, end of life 2029-04-30.
2. **Dependencies that pin the runtime:** Hocuspocus 4 needs Node 22 or later; `better-sqlite3` ships
   prebuilt binaries for Node 26 since 12.10, and version 13 moved to Node-API, whose binaries work
   across Node versions.
3. **Corepack**, which pinned package managers through Node, is no longer shipped with Node from
   version 25: the package manager is installed explicitly.
4. **pnpm 11** (April 2026; needs Node 22+): dependency install scripts are off unless allowed
   (`allowBuilds`, `strictDepBuilds`), packages younger than `minimumReleaseAge` are not installed
   (default one day), exotic sources in transitive dependencies are blocked (`blockExoticSubdeps`,
   default on); the 10.26 fix closed a hole where git-hosted dependencies could run scripts.
5. **npm 11** has `min-release-age` since 11.10, but runs dependency install scripts by default until
   npm 12, which turns them off.

### Options

| Topic | Option | For | Against |
|---|---|---|---|
| Node | **26** | Active LTS from 2026-10-28 to 2027-10-20, supported to 2029-04-30: covers the whole build and first releases | Three weeks before its LTS date at the time of writing |
| Node | 24 | LTS today | Leaves active LTS on 2026-10-20, before S1 is done |
| Package manager | **pnpm 11** | Safest defaults today (finding 4); strict, fast, a lockfile | One more tool to install (finding 3) |
| Package manager | npm 11 | Ships with Node | Install scripts on by default until npm 12 |
| Package manager | Yarn 4, Bun | Fast | Fewer of the safety defaults above (Yarn), no long-term support (Bun, decision-1) |

## Decision

Accepted by the owner on 2026-10-03:

1. **Node.js 26** (LTS from 2026-10-28) for development, tests, the container image and the Proxmox
   installation (decision-8). Pinned in `.nvmrc`, `engines` and `devEngines`; a check fails on another
   major version. Moving to the next LTS is its own change, after the dependencies support it.
2. **pnpm 11**, pinned by the `packageManager` field and installed explicitly (no Corepack).
3. **Exact versions** for every dependency, the lockfile committed, installs from the frozen lockfile
   in the checks and the images; each upgrade is its own change (`frontend.md` §5).
4. **Supply-chain settings:** `minimumReleaseAge` of **7 days**, with a named exception for a
   security fix; dependency install scripts allowed only for packages listed in `allowBuilds` (at
   first the native SQLite module), with `strictDepBuilds` on; `blockExoticSubdeps` on.
5. A **vulnerability audit** (`pnpm audit`, high and above) runs in `make verify` (`frontend.md` §5).

## Consequences

- `make check` (AGENTS.md §12.1) gains the version, lockfile and audit checks in S1.
- `frontend.md` §8 drops "pinned runtime and package-manager versions" and "package-manager safety
  settings" from its open list once accepted.
- The reported SQLite slowdown on Node 24 (decision-3) is measured on Node 26 in S1 rather than
  assumed; `better-sqlite3` 13 (Node-API) is preferred if it avoids it.
- A release younger than 7 days cannot be installed without the named exception: a deliberate delay.
- Not chosen: Node 24 (active LTS ends too soon), npm (scripts on by default), Yarn and Bun.

Sources (2026-10-03, primary): Node.js release schedule (github.com/nodejs/release); Corepack and
Node 25 (nodejs.org/download/release/latest-v25.x/docs/api/corepack.json); pnpm 11 release
(pnpm.io/blog/releases/11.0) and 10.26 (pnpm.io/blog/releases/10.26); pnpm settings
(pnpm.io/settings); npm v12 changes (github.blog/changelog/2026-06-24-upcoming-breaking-changes-for-npm-v12/);
better-sqlite3 12.10 and 13.0 (newreleases.io/project/npm/better-sqlite3/release/12.10.0,
newreleases.io/project/npm/better-sqlite3/release/13.0.0); Hocuspocus 4 requirements
(tiptap.dev/blog/release-notes/hocuspocus-4-stable-release).
