# Interfaces

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

The ways into the server. Every one goes through the same permission check and audit writer
(components.md, rules 2 and 4). Every answer carries a content security policy (scripts, styles, fonts and connections only
from the product's address, styles the client adds by a per-answer nonce given in the page's `csp-nonce` meta
element, no plugins, no framing), `Referrer-Policy: no-referrer` and `nosniff`; HSTS when the public address is
HTTPS (NFR-013, decision-23). Paths are indicative; the exact API is described at implementation,
as an OpenAPI document generated from the Zod contracts; no client is generated from it (decision-15).

| Interface | Who uses it | Authentication | Serves |
|---|---|---|---|
| HTTP API (JSON), `/api/…` | Web client | Session cookie; Fetch Metadata / `Origin` check on changes | Areas A to G |
| Sign-in, `/auth/login`, `/auth/callback`, `/auth/logout` | Browser | OIDC code flow with PKCE | FR-A-01 to FR-A-05, decision-5 |
| Real-time, WebSocket `/api/collab` | Web client | A ticket from the session (`POST /api/documents/{id}/collab`: one document, once, for a minute; says whether it is read-only; rate limited, `HOMELAB_COLLAB_RATE` a minute, 120 by default); the right checked on connect and on every change, the client told with a stateless `read-only` message when it is gone; after each store every client told how far each one's changes are stored (a stateless `stored` message with each client's Yjs clock), so that the bar says saved only once stored (AC-C-09-2); who is here named by the server from the member's record, never as the client claims, and never as an agent (agents arrive with S8) | FR-C-03 to FR-C-05, FR-C-12, decision-2, decision-21 |
| MCP, `/mcp` (Streamable HTTP, revision 2026-07-28) | AI agents | Personal bearer token, scope read or read-write | FR-G-07 to FR-G-10, FR-G-14, decision-7 |
| Share links, `/s/{token}` and its API | External viewers | The token is the grant | FR-A-15 to FR-A-18 |
| Attachments, `GET /api/attachments/{id}` and `GET /api/public/shares/{token}/attachments/{id}` | Web client, share viewers | Session (whoever reads a document that holds or refers to it) or a live share link of such a document, checked per request; served with the type found from its first bytes: raster images inline, SVG and every other file as a download, each with `Content-Security-Policy` (`default-src 'none'; sandbox`, SVG also `style-src 'unsafe-inline'`), `nosniff` and `Cross-Origin-Resource-Policy: same-origin` | FR-C-10, FR-C-11, decision-23 |
| Git webhooks, `/hooks/git/{binding}` | Git hosts | The binding's secret | FR-G-03 |
| Health, `/health/live`, `/health/ready` | Monitors, the reverse proxy | None; no personal data in answers | NFR-041 |

## HTTP API resource groups

| Group | Main operations | Module |
|---|---|---|
| `me` | Who I am, language, theme, long titles (cut or wrapped), layout, my order of collections: some moved before or after another, applied to the order I have now (FR-B-22) | identity |
| `directory` | Members by name or e-mail address and groups by name, for the fields that name who gets a role or a permission | identity |
| `collections` | List, each with the member's role (owner, collection administrator, writer, reader); create, with its roles (administrators); list the roles (whoever reads it); rename and replace the roles at once (collection administrators); unreadable answers 404, not allowed 403 | content, access, admin |
| `documents` | Tree (a document's readable children, each saying whether it holds readable documents and whether the member may edit it; create under it), read (with its ancestors, top first, and whether the member may edit it), read, create, rename, place (move with its children and order among the new siblings, in one change; never into itself; into another collection only from a shared one to a shared one, its own permissions going with it), archive, trash, restore (`PUT /api/documents/{id}/status`, the children following), delete for good from the trash only (`DELETE /api/documents/{id}`), the archived or trashed ones a member may read (`GET /api/documents?status=`); a document says its status, as shown (`status`, its own or a document's above it) and its own (`ownStatus`) ; its description (FR-B-19): `GET /api/collections/{id}/description` for its readers, `PUT` (`{content}`, the editor's JSON checked against the schema, empty taken as none, `invalid_content` otherwise) for whoever renames it, audited `collection.describe` ; its storage chosen when it is made (`storage`: `database`, or `git` for a shared one, its repository made with its first commit; `git_shared_only` for a personal one until S9), never changed ; in a git collection every change to its tree (a document made, renamed, moved, its tags, icon or status changed, an import) is laid out again in its repository and committed after the answer, its author the member, its message from the difference (`Create:`, `Rename:`, `Move:`, `Update:`, `Trash:`); a document is not moved into or out of a git collection (`other_storage`) | content |
| `invitations` | Invite to a personal collection, list its invitations (whoever reads it), withdraw (its owner); the member's pending ones, accept, decline; leave a collection one was given | access |
| `permissions` | A document's own read and edit lists, none meaning inherited: listed by whoever reads it, replaced by whoever edits it; a list giving more than the parent is refused (400) | access |
| `access-requests` | Ask, list (administrators) | access |
| `shares` | A document's live link, or none, for its editors (`GET /api/documents/{id}/share`), made the first time an editor asks (`POST /api/documents/{id}/share`); revoke (`DELETE /api/shares/{id}`); the links a member may see (`GET /api/shares`); what a link shows without a session (`GET /api/public/shares/{token}`: title, markdown and the document's JSON, as it is now where it is open in real time, drawn by the page with `@tiptap/static-renderer`, decision-24; `share_gone` when revoked or unknown; rate limited per address, `HOMELAB_SHARE_LIMIT` a minute, 60 by default); tokens hidden in the logs | access |
| `attachments` | Upload to a document (`PUT /api/documents/{id}/attachments?name=`, the file as the body, `application/octet-stream`, at most `HOMELAB_ATTACHMENT_LIMIT` bytes or 413 `attachment_too_large`, `HOMELAB_UPLOAD_RATE` a minute); set or clear the cover (`PUT /api/documents/{id}/cover`, a raster image the document holds or refers to); a file nothing refers to is swept a day after its upload | writing |
| `history` | A document's versions newest first, a page at a time (`GET /api/documents/{id}/versions?before=&limit=`): each numbered from the first, with its date, its authors (a member, an agent with its member) or who changed it outside a git collection, and the version a restore came from; one version's content (`GET /api/versions/{id}`); both for whoever reads the document (FR-D-03); difference and restore follow (S4) | history |
| `comments` | List, add, reply, react, delete | together |
| `notifications`, `subscriptions`, `pins`, `home` | Per member | together |
| `icons` | A document's icon, set by an editor (`PUT /api/documents/{id}/icon`), and a collection's, by its administrators or a personal collection's owner (`PUT /api/collections/{id}/icon`): a Lucide icon's name with a hue or none, one emoji (`\p{RGI_Emoji}`) while the administrator's setting allows them, or none for the default; every list, collection and document gives its icon; Twemoji's drawings at `/emoji/{code points}.svg`, without a session | content |
| `search`, `tags` | Search with filters; a document's tags, replaced as a whole by an editor (`PUT /api/documents/{id}/tags`, at most 20, each 1 to 40 characters, trimmed and in lower case); the tags in use on the documents a member may read, with how many carry each (`GET /api/tags`); a tag's colour, one of eight hues, changed by an editor of a document carrying it (`PUT /api/tags/{name}`) | search, content |
| `templates` | A collection's templates, each a document marked `template` (FR-B-11, FR-B-12; owner, 2026-10-13): listed for its readers (`GET /api/collections/{id}/templates`), made by its editors (`POST`, `{title}`, audited `template.create`), written in the editor like a document, deleted at once (`DELETE /api/templates/{id}`, `template.delete`); a status change is refused (409) and nothing is made under one; a new document takes `templateId` (`POST /api/collections/{id}/documents`, `/api/documents/{id}/documents`), copying the template as it is now: its title when none is given, its content, tags, icon and image refs (`template_unknown` for one of another collection) | content |
| `export`, `import` | A document as one HTML file (decision-24): `GET /api/documents/{id}/export.html`, for whoever reads it, audited (`document.export`), a download drawn from its JSON as it is now, with the client build's `export.css` and its images and Twemoji drawings as `data:` addresses, no script and its own CSP (`default-src 'none'; img-src data:; style-src 'unsafe-inline'`); printing is the browser's, with print styles. A collection's archive (decision-19): `GET /api/collections/{id}/export` streams a zip of markdown files with front matter in the tree's folders, only what the member reads and nothing from the trash, a git collection's documents with the body their files hold (mentions as links to addresses, decision-25); a link to another document in the archive a relative link to its file, read back by `POST /api/collections/{id}/import` as a link to the document imported (AC-B-13-2); `POST /api/collections/{id}/import` (body `application/zip`, for who edits the collection) answers what was imported and each file skipped with why (`name_taken`, `not_editable`, `no_parent`, `front_matter`); an archive larger than `HOMELAB_IMPORT_LIMIT` is refused with `import_too_large` naming the limit, one that fails a check of decision-19 point 8 with `archive_refused` naming the file and the check, before anything is written; rate limited per address, `HOMELAB_IMPORT_RATE` a minute, 10 by default; audited | content |
| `outside` | A git collection's changes made outside the system brought in: on a document's ticket (`POST /api/documents/{id}/collab`, before it is given) and on "Check now" (`POST /api/collections/{id}/check`, whoever reads the collection, 204); a document's overlaps not yet resolved (`GET /api/documents/{id}/overlaps`, whoever reads it: base, ours and theirs as the editor's JSON, and the commit); one resolved by an editor of its document, whose choice the editor applied in the text (`PUT /api/overlaps/{id}/resolved`, 204, a version recorded); whoever has the document open told with a stateless `outside-change` message (FR-C-06, decision-25 points 9 to 11) | content (git) |
| `bindings`, `ssh-hosts` | Configure sync, approve hosts | git-sync |
| `tokens` | Create, list, revoke MCP tokens | agents |
| `audit` | View, filter, export (administrators) | audit |
| `members`, `groups` | Views (administrators) | admin |
| `settings` | Workspace settings: every member reads them (`GET /api/settings`, whether emoji icons are on, and the deployment's import size), administrators change them (`PUT /api/settings`), audited | admin |

## MCP tools

Offered according to the token's scope (FR-G-14): **read** `list_collections`, `search`,
`get_tree`, `get_document` (with may-edit and may-comment), `get_comments`; **read-write** adds
`create_document`, `update_document` (markdown, merged into the live document), `add_comment`. No tool
deletes, changes permissions or shares (OQ-026).

## Errors

Every error has one shape: status, code, violations (each with its path, its code and, for a value too long or too short, the limit it broke) and the request ID (`frontend.md` §3, NFR-042). Every route declares it as
its `default` response, so no reply leaves unvalidated (NFR-016, decision-15). Every response, errors
included, carries the `x-request-id` and `x-release` headers (NFR-042, NFR-044); the server makes the
request ID and never takes it from the request.
