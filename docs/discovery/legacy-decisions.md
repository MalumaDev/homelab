# Legacy decisions

Status: Draft (G0), 2026-10-02. Task: task-6.

The technical decisions `homelab-v2` made, checked against its code. They are evidence, not
requirements (AGENTS.md §1): what the legacy system *does* is the source of truth, how it was
built is not. Terms: [domain-model.md](domain-model.md).

| ID | Decision | Tag | Evidence |
|---|---|---|---|
| LD-001 | Stack: Node.js and TypeScript server (Express), React 19 client with React Router v7, built with Vite. | [LF] | `legacy:package.json`, `legacy:AI_RULES.md` |
| LD-002 | Sign-in only through an external OIDC provider with PKCE; no local passwords. Outside production a built-in OIDC provider with seeded users runs instead. | [LF] | `legacy:server/oidc.ts`, `legacy:server/config.ts:21-28`, `legacy:server/dev-idp.ts:1-15` |
| LD-003 | Session: one signed cookie carrying `sub`, `email`, `name` and `groups`, valid 8 hours by default. | [LF] | `legacy:server/session.ts`, `legacy:server/config.ts:31-32` |
| LD-004 | Administration is membership of one OIDC group (`admins` by default). An admin bypasses every access check. | [LF] | `legacy:server/config.ts:28`, `legacy:server/guard.ts:11-13`, `legacy:server/content/acl.ts:22`, `:40` |
| LD-005 | Access control: each node is `public` (every signed-in user) or `restricted` (listed groups or users), defaulting to its kind's ACL; every node from the root to the item must allow the user. Read and edit are the same permission. | [LF] | `legacy:server/content/acl.ts:21-47` |
| LD-006 | Storage per kind: either a git repository of markdown files with frontmatter (one commit per save, authored as the user), or Postgres tables `pages`, `revisions`, `comments`. A git-only deployment needs no database. | [LF] | `legacy:server/content/store.ts:32-48`, `legacy:server/content/git-store.ts:197-209`, `legacy:server/content/store-dispatcher.ts:29-66` |
| LD-007 | Concurrency: optimistic, by file modification time (git) or `updated_at` (Postgres); a git conflict opens a diff and manual merge. Postgres kinds edit in real time through Yjs and a separate Hocuspocus server, authorised by a signed token valid 1 hour. | [LF] | `legacy:server/content/store.ts:18-25`, `legacy:server/collab-token.ts`, `legacy:server/config.ts:34`, `legacy:server/hocuspocus-server.ts` |
| LD-008 | History: git commits, or Postgres snapshots at most every 5 minutes; restore adds a new revision. Deleting a Postgres item deletes its revisions. | [LF] | `legacy:server/content/postgres-store.ts:8`, `:167-175`, `:253`, `:301-319` |
| LD-009 | Item lifecycle: `active`, `archived`, `trashed`, kept in frontmatter; delete is permanent and revokes the item's share link. Anyone who can edit an item can delete it. | [LF] | `legacy:shared/types.ts:37`, `legacy:server/routes/api.ts:187`, `:249-259` |
| LD-010 | Everything that is not content (kinds, comments of git kinds, notifications capped at 200 per user, pins, subscriptions, recent views, share links, templates, user directory, tokens) is a JSON file under `DATA_ROOT`. | [LF] | `legacy:server/config.ts:68-83`, `legacy:server/data/notifications.ts:7` |
| LD-011 | Search: an in-memory SQLite FTS5 index rebuilt on every query, filtered by ACL. | [LF] | `legacy:server/search.ts`, `legacy:AI_RULES.md` |
| LD-012 | Public sharing: one link per item, a 160-bit random token, no sign-in and no ACL check. | [LF] | `legacy:server/data/share-links.ts:1-23` |
| LD-013 | Audit: an append-only JSON-lines file of about 30 events (sign-in, item create, save, move, delete, share, admin changes); a write failure is ignored. | [LF] | `legacy:server/audit.ts`, `legacy:server/routes/api.ts:126-984` |
| LD-014 | Rate limiting: an in-memory sliding window, on sign-in and abuse-prone endpoints only. | [LF] | `legacy:server/ratelimit.ts` |
| LD-015 | Git sync: a kind or a page subtree can be bound to an external repository; credentials are encrypted at rest (AES-256-GCM), SSH hosts approved by an admin. | [LF] | `legacy:server/content/binding-store.ts`, `legacy:server/content/git-credentials.ts`, `legacy:server/content/ssh-host-keys.ts` |
| LD-016 | MCP: a separate process, read-only, four tools, running as the owner of a personal token; tokens are stored hashed. | [LF] | `legacy:server/mcp-server.ts:46-80`, `legacy:server/data/mcp-tokens.ts:1-25` |
| LD-017 | One workspace per deployment: no tenants. | [LF] | `legacy:server/index.ts:38-39`, `legacy:client/pages/SettingsPage.tsx:25-26` |

## Notes for the new system

- [II] LD-005 has no read-only access: a team member who can see a page can also change and
  delete it (LD-009). Whether the new system needs viewers distinct from editors: OQ-005.
- [II] LD-008 loses history when a Postgres item is deleted, while git keeps it: the two
  backends behave differently for the same user action.
- [LF] A legacy commit message announces draft and publish actions (legacy commit `c95b26f7`); the
  code has no draft status (`legacy:server/routes/api.ts:187`).
