# Original intent of the legacy project

Status: Draft (G0), 2026-10-02. Task: task-1.

Superseded as the statement of purpose by [`vision.md`](../requirements/vision.md) on 2026-10-02
(AGENTS.md §1); kept as the record of the legacy project's intent.
Tags and citations follow AGENTS.md §3–§4. Open questions live in
[`open-questions.md`](open-questions.md).

## 1. Summary

[II] `homelab-v2` is a **self-hosted knowledge base for a team**: nested documents, organised in
collections, edited in a rich-text editor, with version history, comments, permissions by group
and full-text search. That it serves a team was confirmed by the owner (OQ-002). Users sign in through an external OIDC identity provider. Evidence follows
in §2.

The owner confirmed that `homelab-v2` is the source of truth for what the system does, and that
an earlier description of it as a mammography annotation tool was a leftover from another project
(OQ-001, 2026-10-02).

## 2. What the legacy project says it is

- [LF] The landing page calls it a "Team knowledge base": "The documentation your team actually
  keeps up to date." and "Collections, nested documents, comments and history in one place.
  Search finds the answer; permissions decide who sees it."
  (`legacy:client/pages/LandingPage.tsx:34-39`).
- [LF] The design brief names the product identity a "calm working document" where "the document
  owns the screen" (`legacy:mockup/DESIGN.md`); the mockup file is named
  `Knowledge Base Mockups.dc.html` (`legacy:mockup/`).
- [LF] The build plan is a 16-phase sequence from auth to an MCP server
  (`legacy:BUILD_PLAN.md:18`, `legacy:BUILD_PLAN.md:187`).
- [LF] The product was renamed from "Kaviar" to "homelab" on 2026-09-15 (legacy commit `ccdf14a8`).
- [LF] The project began as a Dyad-generated app on 2026-09-13 (legacy commit `c7bfdbe6`); its
  47 commits span 2026-09-13 to 2026-09-18.

## 3. Capabilities, as built

Checked against the code, not only the plan.

| Capability | Tag | Evidence |
|---|---|---|
| Sign-in only through OIDC with PKCE; one session cookie with `sub`/`email`/`name`/`groups` | [LF] | `legacy:server/oidc.ts`, `legacy:server/session.ts`, `legacy:server/index.ts:46-52` |
| A built-in OIDC provider with three seeded users, outside production only | [LF] | `legacy:server/dev-idp.ts:1-15`, `legacy:server/config.ts:21` |
| Content grouped into "kinds" (collections), each stored in git (markdown files, one commit per save) or in Postgres | [LF] | `legacy:shared/types.ts:19-28`, `legacy:server/content/store-dispatcher.ts` |
| Nested items (tree), reorder, rename, trash, archive | [LF] | `legacy:shared/types.ts:31-42`, `legacy:server/routes/api.ts:78-261`, `:503`, `:525` |
| Access control: public or restricted, by group and by user, inherited from the kind and the ancestors, only ever narrowing | [LF] | `legacy:shared/types.ts:10-16`, `legacy:server/content/acl.ts` |
| Rich-text editor (Tiptap) with one schema shared by client and server; markdown round-trip | [LF] | `legacy:shared/content-extensions.ts`, `legacy:tests/markdown-roundtrip.test.ts` |
| Real-time co-editing (Yjs + Hocuspocus) on Postgres-backed collections | [LF] | `legacy:server/hocuspocus-server.ts`, `legacy:server/routes/api.ts:995` |
| Version history and non-destructive restore | [LF] | `legacy:server/routes/api.ts:281-303` |
| Comments with threaded replies and reactions; mentions of users and groups; notifications; subscriptions | [LF] | `legacy:shared/types.ts:78-81`, `legacy:server/routes/api.ts:320-494` |
| Full-text search, tags, templates | [LF] | `legacy:server/search.ts`, `legacy:server/routes/api.ts:714-747` |
| Public share links that need no sign-in | [LF] | `legacy:server/routes/api.ts:640-693` |
| Import and export of a collection as a zip | [LF] | `legacy:server/routes/api.ts:553-572` |
| Sync of a collection, or of one page subtree, with an external git repository (HTTPS or SSH, credentials encrypted at rest, SSH hosts approved by an admin) | [LF] | `legacy:server/content/binding-store.ts`, `legacy:server/content/git-credentials.ts`, `legacy:server/content/ssh-host-keys.ts`, `legacy:server/routes/api.ts:771-932` |
| YAML for a separate gethomepage.dev dashboard, generated from page frontmatter | [LF] | `legacy:server/homepage.ts:1-2`, `legacy:server/routes/api.ts:988` |
| A read-only MCP server with four tools (`list_kinds`, `search_content`, `list_tree`, `get_item`), each running as one user through a personal token | [LF] | `legacy:server/mcp-server.ts:49-80`, `legacy:server/data/mcp-tokens.ts` |
| Administration: create kinds, manage members and groups, access requests | [LF] | `legacy:server/routes/api.ts:613`, `:754-762`, `legacy:client/pages/AdminPage.tsx` |

## 4. Intent behind the design

- [II] **Content is owned by its authors, not by the tool.** Git-backed collections keep every
  page as a plain markdown file with real commits, and can sync to an outside repository
  (`legacy:BUILD_PLAN.md`, phases 1 and 14). A git-only deployment must not need a database
  (`legacy:AI_RULES.md`, "Content storage").
- [II] **Two ways to write**: an explicit save with merge-conflict resolution for git-backed
  collections, and real-time co-editing for Postgres-backed ones (`legacy:BUILD_PLAN.md`, phases
  3, 5 and 11).
- [II] **Security is part of every feature, not a later phase**: no local passwords, authorisation
  required on every call, the websocket authenticated from the first commit
  (`legacy:AI_RULES.md`, "Hard rules"; `legacy:BUILD_PLAN.md`, phases 0, 2 and 5).
- [II] **Small and self-hosted**: lightweight JSON files instead of extra databases, in-memory
  search instead of a search engine (`legacy:AI_RULES.md`, "Tech stack"). The users are a
  team, not one person (owner, OQ-002, 2026-10-02), even though the name and the gethomepage.dev
  wiring point at a homelab deployment.
- [LF] **Permanently out of scope** in the legacy plan: a plugin or theme marketplace, generic
  kanban or relational boards, native mobile apps and offline editing, AI or LLM features except
  the read-only MCP server (`legacy:BUILD_PLAN.md:10-16`, `legacy:AI_RULES.md:54-56`).
  The owner's answer for the new system (OQ-003, 2026-10-02):
  - wanted, **departing from the legacy project**: offline editing, and an MCP server that reads
    **and writes** (the legacy one only reads);
  - out for now: the marketplace, generic boards, native mobile apps, and any other AI feature.

  These are owner decisions, not yet requirements: they become requirements and `out-of-scope.md`
  entries at G1.

## 5. Where the legacy docs and code disagree

Per AGENTS.md §3, the code describes the actual behaviour.

| Topic | Docs say | Code does |
|---|---|---|
| MCP tokens | One token per user; regenerating invalidates the previous one (`legacy:BUILD_PLAN.md:208`) | Several named tokens per user, each revocable on its own (`legacy:server/data/mcp-tokens.ts:1-4`) |
| Comments | Minimal schema; threading and resolved state only when needed (`legacy:BUILD_PLAN.md`, phase 7) | Threaded replies and reactions exist (`legacy:shared/types.ts:80-81`) |
| Scope | Build only what the current phase specifies (`legacy:AI_RULES.md:54`) | Features with no phase in the plan were built: cover images, pins, recent views, subscriptions, trash and archive, import and export (legacy commits `c95b26f7` to `0c955950`, 2026-09-18) |

## 6. Why it is being replaced

The legacy project was not well structured (owner, OQ-004, 2026-10-02): what it does stays the
source of truth, how it was built does not. The structural problems are in
[`known-problems.md`](known-problems.md).
