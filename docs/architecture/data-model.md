# Data model

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

Where each piece of data lives (decision-3), and the main tables of the system database. Columns
are indicative; the schema is fixed by migrations at implementation (decision-8). Terms:
[glossary.md](../requirements/glossary.md).

## Where data lives

| Data | Git collection | Database collection |
|---|---|---|
| Document content | File in the repository (plain markdown, FR-C-01's elements for git collections) | `yjs_state`, and `documents.content` (the editor's JSON) made from it; `documents.body`, its markdown, made from that (FR-C-02, decision-21) |
| Identifier, title, place in tree, order, tags, status | File metadata (front matter) | `documents` |; `git_path`, a git collection's document's file as last committed (migration 0022, decision-25) | History | Commits | `versions`, `version_authors` | Document (deleted with it), date, the editor's JSON as it was (database collections); its authors, every member (an agent with the member it acts for from S8) who changed it since the version before, in the order of their first change; one at most every `HOMELAB_VERSION_MINUTES` while a document is edited and one when its last participant leaves, each only when something changed | FR-D-01, FR-D-02, CON-009, decision-21 |
| Live editing state | `yjs_state` (working copy, rebuilt from the file if missing) | `yjs_state` |
| Permissions, comments, everything else | Database, never git (FR-B-02) | Database |
| Attachment bytes | Files in the data directory | Files in the data directory |

For git collections the repository is the source of truth for content; the database keeps an index
row per document (`documents`, with the repository path) so that permissions, comments and search can
refer to it by identifier.

## Document files

The one file format of a collection's export archive (decision-19) and of a git collection's repository
(FR-B-02), written here once, as decision-19 asks; one module of the server writes and reads it (S3b step 3).

- **A git collection's documents are under `docs/`** in its repository, its attachments in `docs/assets/`
  (decision-25); an export's documents at the archive's root. With its binding's agents' files on (FR-G-15), the
  bound folder also holds `.mcp.json` and `AGENTS.md`, written by the system with its next commit, never a secret;
  `AGENTS.md` at the folder's top is reserved as `assets` is, never a document's file nor brought in as one.
- **A document is a `.md` file**: front matter between `---` lines, then its body in markdown. A document with
  children is `<name>.md` beside a folder `<name>/` holding them, so the tree is the folder structure.
  `<name>` is the title with the characters no file system takes replaced, a number added when two siblings
  would share it (decision-19 point 2).
- **The front matter holds what FR-B-02 lists, and nothing else**: `id` (FR-B-15), `title`, `order` (among its
  siblings), `status` (`active` or `archived`), `tags`, `icon` (FR-B-20). No permissions, comments, authors or
  member identifiers (FR-B-02, AC-B-02-1). Read with `yaml` under decision-19 point 10's limits.
- **The body is the git profile's markdown** (FR-C-01) in a git collection, the full profile's in an export
  (FR-C-02).
- **A mention is a link to the member's e-mail address**, its text `@` and the member's name; a member without
  an address is the text alone. Reading the file, the system finds the member by that address (FR-C-01,
  AC-C-01-2; owner, 2026-10-13).
- **An image or an attached file is a relative link to its file in the repository**, beside the document;
  in the collection's one `docs/assets/` folder, named as uploaded (decision-25). An export keeps the system's
  `attachment:` links until task-75 puts attachments in archives (FR-B-02, AC-B-02-2).
- **A link to another document the collection holds is a relative link to its file**, with `.md` and, for a
  heading, `#` and the heading's anchor as GitHub makes it; a link to a document elsewhere is the system's
  full address, with its origin. A link chosen by `@` (FR-F-13) holds only the document's id: in markdown it is
  a link whose text is `@` and the title and whose address is `/documents/<id>`, made relative or full as any
  link, its title written only for a document the repository holds, none in a database collection's body (the
  text `@` alone), and read back as the same link (AC-F-13-3). A rename or a move rewrites the links to the document in the same commit; reading a file, the system
  finds the document by the path; a path no document has is kept as it is (FR-C-01, FR-B-13 to FR-B-15,
  AC-C-01-3, AC-B-13-2; owner, 2026-10-14).
- **A git collection's history is its commits**: a version's author is its first author, the others its
  co-authors, each with their name and e-mail address (FR-D-01).

## Main tables

```mermaid
erDiagram
  COLLECTION ||--o{ DOCUMENT : contains
  DOCUMENT ||--o{ DOCUMENT : "parent of"
  DOCUMENT ||--o{ VERSION : "has"
  DOCUMENT ||--|| YJS_STATE : "live state"
  DOCUMENT ||--o{ PERMISSION : "narrowed by"
  COLLECTION ||--o{ PERMISSION : "defaults"
  DOCUMENT ||--o{ COMMENT : "discussed in"
  COMMENT ||--o{ COMMENT : "replies"
  COMMENT ||--o{ REACTION : has
  DOCUMENT ||--o{ ATTACHMENT : has
  DOCUMENT |o--o| SHARE_LINK : "shared by"
  COLLECTION ||--o{ TEMPLATE : has
  BINDING }o--|| COLLECTION : "binds (whole or subtree)"
  MEMBER ||--o{ SESSION : has
  MEMBER ||--o{ MCP_TOKEN : owns
  MEMBER ||--o{ NOTIFICATION : receives
  MEMBER ||--o{ SUBSCRIPTION : holds
  MEMBER ||--o{ PIN : keeps
  MEMBER ||--o{ RECENT_VIEW : has
  AUDIT_ENTRY }o--o| MEMBER : "actor"
```

| Table | Holds | Rests on |
|---|---|---|
| `collections` | Name, storage (git or database), kind (shared or personal), owner for a personal one, creation date; `description`, the editor's JSON or none (migration 0020, FR-B-19); `git_head`, the last commit of a git collection's repository the system knows: its own, or the last one it brought in (migration 0021, decision-25); not moved past a commit made outside that it has not brought in yet; `archived_at`, when an administrator archived a personal collection, none once restored (migration 0042, FR-B-17), or when a collection of the desktop app's local mode was moved onto a server; `moved_to`, that server's address for it (migration 0049, FR-G-27) | FR-B-01, FR-B-16, FR-B-17, FR-G-27 |
| `invitations` | Personal collection, invited member or group (never every member), right (read or edit), when a member accepted (a group's counts at once); withdrawing or declining deletes it | FR-A-19 |
| `collection_order` | Member, collection, position: the member's own order of their collections; one without a row comes after, by name | FR-B-22 |
| `invitation_leaves` | Invitation, member who left the collection through it, date; a group's access also needs current membership | FR-A-19 |
| `emergency_accesses` | Administrator, personal collection, reason, start, end | FR-A-20 |
| `documents` | Stable id, collection, parent, order, title, status (active, archived or trashed, set on the document moved there only; those under it follow) and when it changed, tags, creator, dates; body for database collections, repository path for git ones | FR-B-02 to FR-B-10, FR-B-15 |
| `permissions` | Collection, document (none for the collection's roles), right (read, edit, or admin on a collection only), subject (every member, a group by name, a member); a document's rows only narrow its parent's; one row per grant | FR-A-07 to FR-A-10 |
| `versions` | Document, author (member, or agent with its member), or `outside`, who made a change brought in from outside a git collection's files as git names them (`Name <address>`, migration 0024), date, content snapshot (the editor's JSON), the version a restore came from (`restored_from`, migration 0025). The history a member reads, in both storages: a git collection's commits are made from these rows and stay the repository's own history (owner, 2026-10-14, S4 plan) | FR-D-01 to FR-D-06, CON-009 |
| `yjs_state` | Document (deleted with it), encoded Yjs state (Hocuspocus persistence), when it was stored; the stored form of a database collection's document; `documents.content` (the editor's JSON) and `documents.body` (its markdown) are made from it whenever it is stored | decision-2, decision-21, FR-C-02 |
| `overlaps` | Where a change from outside a git collection's files and one made in the system changed the same words (decision-25 points 10 and 11): document (deleted with it), the commit that brought it, the blocks before (base), the system's (ours) and the file's (theirs) as the editor's JSON, when, when resolved (migration 0024) | FR-C-06 |
| `comment_threads`, `comments`, `comment_reactions` | A thread: its document (deleted with it), its passage as two Yjs relative positions (base64, made and resolved by the browser, never by the server) and the words it was made on, or none for the whole document, who resolved it and when; its comments: author, the agent written through if one (FR-G-09, migration 0046), text (none once deleted with replies kept), date; reactions: comment, member, kind from the fixed set. Detached is seen by the browser, never stored. Migration 0027 | FR-E-01 to FR-E-04, FR-E-16, decision-26 |
| `notifications` | A member's (deleted with them): kind (mention, comment, version, access asked, access given, sharing asked, approved, declined, done, a personal collection opened through emergency access with the reason, a link of it revoked there, a personal collection given to a new owner, archived or restored by an administrator, with the reason, a local account paused), what it is about, a document, a collection or a member (deleted with either; migration 0031 made the table again for the collection, 0044 added the member), and its title when sent, who acted (none once gone), at most 200 characters of the comment, date, when read; the newest 200 per member kept, older ones deleted as each is written. Migration 0028 | FR-E-06 to FR-E-09, FR-E-11 |
| `subscriptions` | Member, document, date; both deleted with either. Migration 0028 | FR-E-10 |
| `pins`, `recent_views` | A member's (deleted with them): document (deleted with it), when pinned or last viewed; a view is the document's page read, written again when viewed again, the newest 50 kept. Migration 0029 | FR-E-12, FR-E-13 |
| `templates` | No table of their own: a template is a row of `documents` with `template = 1` (migration 0019), its content, tags and icon a document's; kept out of the tree, the status lists and the export (owner, 2026-10-13) | FR-B-11, FR-B-12 |
| `share_links` | Document, token, creator, views | FR-A-15 to FR-A-18 |
| `emergency_access` | An administrator's emergency access to a personal collection (deleted with either): the reason, when it started and when it ends, moved to then when ended early (migration 0041); while it lasts the administrator reads the collection and edits nothing; the audit's `emergency.start` and `emergency.end` name the row, `emergency.read` each document opened | FR-A-20, FR-A-18 |
| `collection_changes` | A personal collection given to another member, archived or restored by an administrator (deleted with the collection or the administrator): the action, the reason, when (migration 0042); the audit's `collection.give`, `collection.archive` and `collection.restore` name the row | FR-B-17 |
| `sharing_requests` | A personal collection's requests to be made shared (deleted with it): when asked, when answered, by whom, approved or declined, the reason; one open at a time. Migration 0031 | FR-B-21 |
| `access_requests` | Requester and document (deleted with either), the note's first 200 characters, when asked, when closed; one open per member and document, closed when a change to roles, permissions or invitations lets the member read it. Migration 0030 | FR-A-14 |
| `attachments`, `attachment_refs` | An attachment: the document it was uploaded to, its uploader, name, type found from its first bytes (an image shown, or a file downloaded), size, date; its bytes in the data directory under its identifier; in a git collection, its file's path under `docs/assets/` once a commit has named it (decision-25 point 7). Which documents refer to it, by their text or a version (kept on every store and version); one referred to by none is swept 24 hours after its upload (decision-23) | FR-C-10, FR-C-11 |
| `members` | Subject, name, e-mail, language, theme (light, dark or the device's), long titles in the tree (cut or wrapped), layout; the groups they last signed in with, kept past their session for a group's mention and for judging a member named by a document (migration 0028) | FR-A-03, FR-G-11, FR-G-13, FR-F-10, FR-F-12 |
| `documents.icon`, `collections.icon` | The icon as its contract's JSON, or none for the default | FR-B-20 |
| `tags` | Name (trimmed, lower case), hue (one of eight; from the name when made, then an editor's choice) | FR-B-10 |
| `document_tags` | Document (deleted with it), tag | FR-B-10 |
| `search_index`, `search_keys`, `search_pending` | The search index, an FTS5 table (`unicode61`, accents removed): a document's title, the words a reader reads in it and its tags, each stemmed in Italian and in English (`title_it`, `title_en`, `text_it`, `text_en`, `tags_it`, `tags_en`), and the words as read (`text`, not searched), from which a result's passage is cut; its row deleted with the document. `search_keys` gives each document the number of its row in the index (migration 0033, NFR-002 measured: a row found by that number, not by reading the index). `search_pending` holds the documents to index, marked by triggers when a document is added or its title, content, markdown or tags change, and taken by the indexer every second, outside the request; every document marked once by migrations 0032 and 0033 | FR-F-01, FR-F-02, FR-F-05, decision-4, decision-27 |
| `document_links` | The documents a document links to, by `@` or by a link to a document's address: the document linking (deleted with it) and the one linked (any id, kept as written). Written by the indexer as it indexes the document, from what is stored; every document indexed again by migration 0035 | FR-F-14 |
| `git_credentials`, `git_credential_shares` | A member's git credentials (FR-G-18): owner, name, kind (`token` or `ssh`), the token's user name, the value sealed with AES-256-GCM and the key `credentials.key` of the data directory, the row's id as additional data (decision-28 point 7); with whom each is shared, members by id and groups by name, deleted with it (migration 0036) | FR-G-18, FR-G-04 |
| `ssh_hosts` | The SSH host keys an administrator approved (FR-G-05): host, port, key type, public key, SHA-256 fingerprint, who approved it and when; one per host, port and type (migration 0037). Written at start and at each change to `<data directory>/ssh/known_hosts`, the only known hosts of a connection over SSH (decision-28 point 6) | FR-G-05 |
| `git_bindings` | A git collection, or one document's subtree, bound to a remote (FR-G-01): address, branch, folder, credential (none once deleted, FR-G-18), each member's own first or not (FR-G-04), the agents' files written or not (`agent_files`, off by default, FR-G-15, migration 0048), the host's secret sealed (decision-28 point 8), who bound it and when, its last fetch, push, call from the host and error (FR-G-17); `collections.git_folder` the folder of a git collection's documents in its repository, `docs` until a binding names another (migration 0038); for a subtree, whose documents below the bound one live in a repository of the binding's own, `git_head` the last commit the system knows and `git_folder` the folder its files are laid out in now (migration 0039) | FR-G-01, FR-G-04, FR-G-17 |
| `shares` | Document (deleted with it), token (192 random bits, kept so the same link is given again), creator, date, views, revocation date; one live link per document | FR-A-15 to FR-A-18 |
| `local_accounts` | A member's local account (deleted with them): the username, lower-cased and unique; the password as an Argon2id PHC string; whether it must be changed; when disabled; the wrong passwords in a row and the pause they led to (migration 0043). The member's own row holds its name and groups, its subject one of the system's own (`local:` and a random UUID); the desktop app's one person has the subject `desktop` and no local account (FR-G-23) | FR-A-21, FR-A-22, FR-A-24, decision-29 |
| `sessions` | SHA-256 of the cookie's random token, member, the groups of that sign-in, expiry | decision-5, FR-A-03, FR-A-04 |
| `sign_ins` | Sign-ins in progress: state, PKCE verifier, nonce, the address to return to | decision-5, FR-A-01, FR-A-04 |
| `document_locks` | Document (one lock each, deleted with it), its editor, whom it keeps to reading (`everyone`, `agents`, `others`: everyone but its editor's agents), until; removed when it ends (migration 0047) | FR-C-16 |
| `mcp_tokens` | Member (deleted with them), name (unique among the member's tokens in use; it names the agent in `audit.actor_agent` and `version_authors.agent`), the token's SHA-256 only, access (`read` or `write`), whether its agent may mention members (off by default, FR-G-22, migration 0046), created, expiry (optional), last use, revoked (kept, never used again) (migration 0045) | FR-G-09, FR-G-10, FR-G-22 |
| `bindings`, `git_credentials`, `ssh_hosts` | Bound part, remote, branch, subfolder, mode; encrypted credentials; approved fingerprints | FR-G-01 to FR-G-05 |
| `audit` | Time, actor, action, target, outcome; append-only by triggers: no update, no INSERT OR REPLACE of an entry, and a deletion only of an entry older than the cutoff `audit_purge` (one row) holds while the daily removal runs, in one transaction (`HOMELAB_AUDIT_RETENTION_DAYS`, at least 30, unset forever; migration 0026). Each version recorded writes `document.version` with it, its first author the actor, or, for a change made outside a git collection's files, the member whose action brought it in | FR-D-07 to FR-D-10 |
| `settings` | Workspace settings, one row: emoji icons on or off (off by default); whether making a personal collection shared waits for an administrator's approval (on by default, migration 0031, FR-B-21); the appearance: the name shown, each theme's accent colour and the logo's type and time set, its file `appearance/logo` in the data directory (migration 0040, FR-G-16, FR-G-19); later the offline set and intervals | FR-B-20, FR-C-13, NFR-040, FR-G-16, FR-G-19 |
| `search_index` | FTS5 table: title, body and tags, stemmed in Italian and English | decision-4 |
| `schema_migrations` | Applied migrations | decision-8 |
