# Components

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

How the code is divided. The structure answers the legacy project's problems directly: one router
file for every endpoint (KP-001), large single components (KP-002), few tests (KP-003), features with
no plan (KP-004).

## Rules

1. **Modules by feature, not by layer** (KP-001, `docs/engineering/frontend.md` §2). Each module owns
   its routes, its MCP tools, its domain logic and its storage, and exposes a small interface to the
   others.
2. **One permission check** (FR-A-09, FR-A-11). Every way in (HTTP, real time, MCP, search,
   notifications, export) asks the `access` module; nothing else decides who may read or edit.
3. **One storage layer per kind of data** (decision-3). Only it touches SQLite, git or the attachment
   files; the search interface lives there too (decision-4).
4. **One audit writer** (FR-D-07 to FR-D-09, AGENTS.md §12.1). Every change that the history or audit
   records goes through it, in the same transaction; if the audit cannot be written, the change is
   refused.
5. **One editor schema** (decision-1, decision-6, decision-21). The `editor-schema` module is shared by the
   client and the server: markdown conversion, agent writes and indexing all use it. It holds two profiles,
   the full one and a git collection's (FR-C-01), and the stored form: the Yjs state and the editor's JSON
   made from it, markdown made from that (FR-C-02); and a comment's passage, two Yjs relative positions made
   from a selection and resolved back, detached when they meet (FR-E-04, decision-26).
6. **Transport adapters are thin.** HTTP routes, Hocuspocus hooks and MCP tools only translate
   requests into calls to modules; they hold no rules of their own, so the same rule cannot differ by
   way in.

## Server modules

```mermaid
flowchart LR
  subgraph adapters["Transport adapters"]
    http["HTTP routes"]
    rt["Hocuspocus hooks"]
    mcp["MCP tools"]
    wh["Git webhooks"]
  end
  subgraph domain["Domain modules"]
    identity["identity<br/>(A1, A2)"]
    access["access<br/>(A3 to A5)"]
    content["content<br/>(B1 to B5)"]
    writing["writing<br/>(C1 to C5)"]
    history["history<br/>(D1)"]
    audit["audit<br/>(D2)"]
    together["together<br/>(E1 to E4)"]
    search["search<br/>(F1)"]
    sync["git-sync<br/>(G1)"]
    agents["agents<br/>(G2, G3)"]
    admin["admin<br/>(G4)"]
  end
  subgraph shared["Shared"]
    schema["editor-schema"]
    storage["storage layer"]
    config["config"]
    jobs["jobs"]
  end
  adapters --> domain
  domain --> access
  domain --> audit
  domain --> storage
  writing --> schema
  search --> schema
  agents --> schema
  jobs --> history
  jobs --> search
  jobs --> sync
```

| Module | Serves | Owns |
|---|---|---|
| `identity` | FR-A-01 to FR-A-06 | OIDC sign-in (openid-client), sessions, the member directory, administrators (decision-5) |
| `access` | FR-A-07 to FR-A-18 | Permissions and their inheritance, the readable-documents query, access requests, share links, invitations, emergency access |
| `content` | FR-B-01 to FR-B-15, FR-C-16 | Collections, the document tree, stable identifiers, lifecycle, tags, templates, export and import; locks on documents (`content/locks.ts`), applied where a member's rights on a document are worked out (`access/places.ts`, `documentAt`), so that every route keeps to them |
| `writing` | FR-C-01 to FR-C-13 | Real-time sessions (Hocuspocus), per-change permission checks, presence, offline settings, attachments |
| `history` | FR-D-01 to FR-D-06 | Versions on interval and on leave, differences, restore; git commits for git collections |
| `audit` | FR-D-07 to FR-D-11 | The append-only audit, its writer, viewing and export |
| `together` | FR-E-01 to FR-E-13 | Comments, reactions, mentions, notifications (with delivery channels, CON-012), subscriptions, pins, home |
| `search` | FR-F-01 to FR-F-05 | The FTS5 index, stemming (Snowball's own JavaScript, decision-27), ranking, snippets, the indexer that takes the documents its triggers mark |
| `navigation` (client only) | FR-F-06 to FR-F-10 | Tree, breadcrumbs, outline, palette, find and replace, layout |
| `git-sync` | FR-G-01 to FR-G-06, FR-G-15 | Bindings, push and pull, credentials, SSH host approval, MCP configuration in repositories |
| `agents` | FR-G-07 to FR-G-10, FR-G-14, FR-G-21 | The agent's operations as plain functions of a member and what they ask (`agents/agents.ts`): a document as markdown, its outline and sections, search by passages, comments; the routes `/api/agent/…` and the OpenAPI document over them; the MCP server (`agents/mcp.ts`, step 5), each tool one request to those routes with the same token, and the command-line client over the same routes (`packages/cli`, served by `agents/cli.ts` with its skill file, step 6); a passage or a section replaced, merged into the live document through `realtime`'s `change` as the agent, and comments through `content`'s `writeComment` (step 4b). Tokens are `identity`'s (`identity/tokens.ts`) |
| `admin` | FR-G-11, FR-G-12 | Members and groups views, collection settings |
| `i18n` (client) | FR-G-13 | Lingui catalogues, language choice |
| `shell` (client) | FR-F-12, FR-A-05 | The frame around every screen: the top bar, the member's menu (language, theme, signing out), the theme on the page |
| `jobs` | NFR-001 to NFR-003, NFR-031 | Background work off the request path: versions, indexing, git, backups |
| `config` | NFR-040, NFR-043 | Settings from the environment, checked at start |

## Client modules

Folders by feature (`frontend.md` §2): `tree`, `document` (view and editor), `comments`, `search`,
`share`, `history`, `notifications`, `home`, `admin`, `settings`, plus `api` (the one access layer,
`frontend.md` §3), `offline` (y-indexeddb, the offline set, status), `i18n` and `ui` (our components on
React Aria). A view renders only what it is given; a container reads data and passes it down
(`frontend.md` §2).

## Tests

Each acceptance criterion becomes a test whose name starts with its ID (AGENTS.md §12.1); each module
has its own tests (KP-003); authorisation tests cover every endpoint and MCP tool for every role
(NFR-015).
