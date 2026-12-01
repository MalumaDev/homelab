# Product

<!-- impeccable:product-schema 1 -->

Status: Written 2026-10-08 with the owner's answers (task-66); brought up to date 2026-12-01 with the owner's
confirmation: the desktop app, local accounts, the name and logo, the measures and the first release.

The product record that design work reads before touching the interface. It summarises and links; the
authoritative sources are [vision.md](docs/requirements/vision.md),
[scope.md](docs/requirements/scope.md), [stakeholders.md](docs/requirements/stakeholders.md) and the
requirements they lead to. Where this file and they disagree, they win and this file is fixed.

## Platform

web

## Users

- **Primary: the member who edits** (owner, 2026-10-08): a team member who writes, organises and
  finds the team's working knowledge (runbooks, decisions, checklists, how-tos), alone or together in
  real time, sometimes offline. The interface is designed for their daily work first.
- Secondary: the member who only reads a document (reads, finds and comments; never sees edit controls
  they cannot use, CON-010), the administrator, and the external viewer of a share link. AI agents use
  the MCP server or the command-line client, not the interface, but their edits appear in it as theirs
  (CON-009).
- **One person alone** (owner, 2026-11-26; CON-002, scope G6): someone who uses homelab on their own
  computer with the desktop app, with no server and no sign-in, what only a team needs left out; the same
  app opens their team's servers, each with its own sign-in, and moves a collection made alone onto one.
- One team: 20 people today, 5 at once, with no design choice that caps growth (CON-008).

## Product Purpose

A self-hosted knowledge base for one team: nested documents in collections, written in a rich-text
editor, with version history, comments, notifications and search, shown only to the people who may see
them. Success is the scenarios in [scope.md](docs/requirements/scope.md) working for people and agents
at today's size ([vision.md](docs/requirements/vision.md), *Success*).

## Positioning

**The team owns its content** (owner, 2026-10-08): documents can live as plain markdown files in a git
repository the team controls, and every collection can be exported (vision principle 1; scope B5, G1).
A hosted wiki cannot truthfully make this claim; design work protects it, for example by never
presenting content as locked inside the product.

## Operating Context

- Self-hosted, one deployment per team, as a container image behind the team's reverse proxy or the
  bundled Caddy; sign-in through the team's own OIDC provider, accounts homelab keeps itself, or both
  (CON-006). Backed up every day, restored and upgraded by the deployment guide (`deploy/README.md`).
- The desktop app on Windows and Linux: an Electron window showing the same web interface over a server
  on the person's own computer (decision-31); not signed yet, macOS not yet tested.
- Used in a desktop browser for most writing; mobile browsers from 360 px wide must work (NFR-050).
- A collection's storage is a git repository or the database; git collections may also change outside
  the system, and those changes are merged in (scope C3, G1).
- Real-time editing alongside other members and AI agents; offline edits merged when the connection
  returns, overlaps reported (scope C2 to C4).

## Capabilities and Constraints

- Capabilities: [scope.md](docs/requirements/scope.md), areas A to G; exclusions:
  [out-of-scope.md](docs/requirements/out-of-scope.md) (no marketplace, no boards, no native mobile
  apps, no other AI feature, CON-004); a desktop app is in scope (G6).
- Read and edit are separate permissions, inherited and only ever narrowed (CON-005).
- Every interface text in English and Italian, English by default; document content is never
  translated (CON-007, FR-G-13).
- Every change has an author; people and agents are told apart (CON-009).
- Terms: [glossary.md](docs/requirements/glossary.md).
- The name the interface shows is **homelab** by default; an administrator sets the organisation's name
  and logo instead, shown wherever the system names itself (FR-G-19).

## Brand Commitments

The visual direction is settled in decision-17 (accepted 2026-10-06), with its tokens in
[docs/design/tokens.css](docs/design/tokens.css) and the prototype
[docs/design/shell.html](docs/design/shell.html); this file does not repeat it. Product-level
commitments from it: no emoji in the interface; the accent colour is an administrator's setting
(FR-G-16); each member chooses light, dark or the device's setting (FR-F-12).

## Evidence on Hand

- The only content is demo content in the legacy project, which need not be moved (CON-011); mockups
  and tests use synthetic content only (AGENTS.md §9).
- Measured (S10 step 1, `make measure`, the release image with set resources): at the reference load
  on 1 CPU and 1 GB, a document opens in 119 ms, a search answers in 108 ms (95th percentile) and every
  real-time change is seen within 43 ms; at five times the load on 4 CPUs and 4 GB, every target still
  met ([s10-first-release.md](docs/plans/s10-first-release.md)).
- The first release, 0.1.0, is built (`make release`) but not yet published.
- There are no customers, testimonials or published deployments: none may be invented.

## Product Principles

1. The team owns its content: plain files, exportable, in a repository it controls.
2. Nobody sees more than they may, and nobody sees a control they cannot use.
3. Nothing is lost: every change is in the history and can be restored; overlaps are reported, never
   dropped silently.
4. Every change has an author, person or agent, and the interface says which.
5. The editor's daily work comes first: writing, organising and finding beat administration.

## Accessibility & Inclusion

WCAG 2.2 AA, checked automatically and by a keyboard and screen-reader walkthrough at each milestone
(NFR-020); no horizontal scroll at 320 px (decision-17); every text fits in both English and Italian.
