# Domain model and glossary

Status: Draft (G0), 2026-10-02. Task: task-6.

The legacy project's terms. Since G2 the glossary is [glossary.md](../requirements/glossary.md)
(AGENTS.md §7.2). Terms come from the legacy code; the decisions behind them are in
[legacy-decisions.md](legacy-decisions.md).

## Terms

| Term | Meaning | Evidence |
|---|---|---|
| Workspace | One deployment and everything in it; there is one per installation. | LD-017 |
| User | A person signed in through OIDC, known by `sub`, with a name, e-mail and groups. | `legacy:shared/types.ts:3-8` |
| Group | An OIDC group claim. Used for access and for `@group` mentions. | `legacy:server/data/user-directory.ts` |
| Admin | A user in the admin group. | LD-004 |
| Kind | A top-level collection of items, with a label, a storage backend and a default ACL. Called a "collection" in the UI. | `legacy:shared/types.ts:19-28`, `legacy:client/pages/LandingPage.tsx:39` |
| Item | A document in a kind, at a path; it can hold child items (then it is also a folder). Has a title, body (markdown), frontmatter, tags, order and status. | `legacy:shared/types.ts:30-54` |
| Frontmatter | The metadata of an item (YAML in git kinds): ACL, status, tags, homepage entry and others. | `legacy:server/content/frontmatter.ts` |
| ACL | `visibility`, `allowedGroups`, `allowedUsers` on a kind or an item. | LD-005 |
| Revision | One saved state of an item: a git commit or a Postgres snapshot. | LD-008 |
| Comment | A note anchored to a place in an item, with replies and reactions. | `legacy:shared/types.ts:73-83` |
| Mention | `@user` or `@group` in a comment, which notifies those users. | `legacy:server/data/mentions.ts` |
| Notification | A message to one user: a mention, or a save of an item they subscribe to. | `legacy:server/data/notifications.ts` |
| Subscription | A user's request to be notified when an item is saved. | `legacy:server/data/subscriptions.ts` |
| Pin | An item a user keeps at hand. | `legacy:server/data/pins.ts` |
| Template | A reusable starting body and frontmatter for new items of a kind. | `legacy:server/data/templates.ts:8-35` |
| Share link | A public URL that shows one item without sign-in. | LD-012 |
| Binding | The link between a page subtree and an external git repository. | LD-015 |
| MCP token | A personal token with which an MCP client acts as its user. | LD-016 |
| Agent | An AI client that reads and edits documents through the MCP server, with the token of one user; its edits are shown as its own (new system, not in the legacy project). | CON-008, CON-009 |
| Access request | A signed-in user's request to be given access. | `legacy:server/routes/api.ts:613` |

## Relations

```mermaid
erDiagram
  WORKSPACE ||--o{ KIND : contains
  KIND ||--o{ ITEM : contains
  ITEM ||--o{ ITEM : "has children"
  ITEM ||--o{ REVISION : "has history"
  ITEM ||--o{ COMMENT : "is discussed in"
  COMMENT ||--o{ COMMENT : "has replies"
  ITEM |o--o| SHARE_LINK : "is shared by"
  ITEM |o--o| BINDING : "is synced by"
  USER }o--o{ GROUP : "belongs to"
  USER ||--o{ SUBSCRIPTION : holds
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ MCP_TOKEN : owns
  SUBSCRIPTION }o--|| ITEM : "watches"
```
