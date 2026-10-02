# Functional requirements

Status: Draft (G2), 2026-10-02. Area A: task-20, task-21. Area B: task-22.

[NR] What the system does, by area of [scope.md](scope.md) (`FR-<area>-##`, AGENTS.md §10). The
*Capabilities* column is the scope capability a requirement serves; *Source* is its provenance.
Acceptance criteria: [acceptance-criteria.md](acceptance-criteria.md). Terms:
[domain-model.md](../discovery/domain-model.md).

"Member" is any signed-in user; "reader" and "editor" are what a member may do on a given document
(CON-005).

## A. Access

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-A-01 | Members sign in only through the configured OIDC provider, with the authorisation code flow and PKCE. There is no other way to sign in. | A1 | CON-006, LD-002 |
| FR-A-02 | The provider is set by configuration only: issuer, client, the claim that carries groups and the administrator group. Any standards-compliant OIDC provider works without a code change. | A1 | CON-006 |
| FR-A-03 | At every sign-in the member's identity is taken from the provider: a stable subject, a display name (falling back to the username, then the e-mail, then the subject), the e-mail, and the groups. A change of groups at the provider takes effect at the next sign-in. | A1 | `legacy:server/oidc.ts:107-116` |
| FR-A-04 | A session lasts a configured time (8 hours by default). After it ends, the next request asks the member to sign in again, and after signing in they return to the page they asked for, if it belongs to the system. | A1 | LD-003, `legacy:server/oidc.ts:66` |
| FR-A-05 | Signing out ends the member's session in the system. The session at the OIDC provider is not ended, as is common practice: signing in again may need no password. | A1 | `legacy:server/oidc.ts:120-123`, owner 2026-10-02 |
| FR-A-06 | Administrators are the members of the configured administrator group. An administrator may read and edit every document and administer the system. | A2 | LD-004 |
| FR-A-07 | Each collection has default permissions: who may read and who may edit, each one either every member, or a list of groups and members. | A3 | CON-005, LD-005 |
| FR-A-08 | A document may set its own read and edit permissions, in the same form. Where it sets none, it inherits its parent's, up to the collection's. | A3 | CON-005 |
| FR-A-09 | Permissions only narrow: a member may read a document only if the collection and every ancestor allow them to read it, and may edit it only if they all allow them to edit. A document's settings never give more than its parent gives. | A3 | CON-005, OQ-006 |
| FR-A-10 | Edit includes read. Read includes commenting. | A3 | CON-005, CON-010 |
| FR-A-11 | Every way in (the interface, the API, real-time editing, the MCP server, search, notifications, export) checks permissions on the server. A member never receives the title, content or existence of a document they may not read. | A3 | CON-005, LD-011 |
| FR-A-12 | A member who may edit a document may change its permissions, within the limits of FR-A-09. An administrator may change any. | A3 | LD-005, owner (OQ-013) |
| FR-A-13 | The interface offers only what the member may do: a reader sees no editing controls. | A3 | CON-005 |
| FR-A-14 | A member who cannot read a document can ask for access to it, with an optional note of at most 200 characters. Every administrator is notified, and grants it by changing the document's permissions. | A4 | `legacy:server/routes/api.ts:613-636` |
| FR-A-15 | A member who may edit a document can create a public share link for it. A document has at most one link: asking again returns the same one. | A5 | LD-012, owner (OQ-014) |
| FR-A-16 | A share link shows that one document, read-only and without sign-in: not its children, comments or history. Its token is random, at least 160 bits, and cannot be guessed from the document. | A5 | LD-012 |
| FR-A-17 | A share link is revoked by a member who may edit the document or by an administrator, and is revoked when the document is deleted. A revoked link shows that the share no longer exists. | A5 | `legacy:server/routes/api.ts:249-259`, `:651-660` |
| FR-A-18 | Members list the share links they created, with each link's document, creation date and number of views; administrators list every link. | A5 | `legacy:server/routes/api.ts:662-690` |

## B. Organising content

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-B-01 | An administrator creates a collection with a name, its storage (a git repository or the database) and its default permissions (FR-A-07). The storage is chosen at creation and does not change. | B1 | LD-006, `legacy:server/routes/api.ts:762-768` |
| FR-B-02 | A deployment whose collections all use git storage runs without a database for content. | B1 | LD-006 |
| FR-B-03 | Documents form a tree in their collection: any document can hold child documents. | B2 | `legacy:shared/types.ts:30-41` |
| FR-B-04 | A member creates a document at the collection's top level or under a document only where they may edit (FR-A-09). A new document has a title, and starts empty or from a template (FR-B-11). | B2 | `legacy:server/routes/api.ts:104-128` |
| FR-B-05 | An editor renames a document, and moves it with its children elsewhere in the same collection where they may also edit. A document cannot be moved into itself or its own children. | B2 | `legacy:server/routes/api.ts:195-216` |
| FR-B-06 | An editor sets the order of the children of a document, or of the collection's top level; the order is kept for every member. | B2 | `legacy:server/routes/api.ts:261-276` |
| FR-B-07 | An editor archives a document, or moves it to the trash; both hide it from the tree, and both can be undone. Each member lists the archived and the trashed documents they may read. | B3 | LD-009, `legacy:server/routes/api.ts:503-545` |
| FR-B-08 | An editor deletes a document permanently from the trash. A deleted document, its history and its share link are no longer reachable in the system. | B3 | LD-008, LD-009 |
| FR-B-09 | Archiving, trashing and deleting a document apply to its children too, and undoing them restores them too. | B3 | owner (OQ-015) |
| FR-B-10 | An editor adds tags, free short texts, to a document. Each member can list the tags in use on the documents they may read. | B4 | `legacy:server/routes/api.ts:723-725` |
| FR-B-11 | A template is a named starting title, body and metadata for one collection. Creating a document from it copies them; later changes to the template do not change the document. | B4 | `legacy:server/data/templates.ts:8-35` |
| FR-B-12 | Templates are created, changed and deleted by the collection's editors and by administrators. | B4 | owner (OQ-016) |
| FR-B-13 | A member exports a collection as one archive of markdown files with their metadata, in the tree's folder structure. It holds only the documents they may read, and nothing from the trash. | B5 | `legacy:server/routes/api.ts:553-570` |
| FR-B-14 | A member imports such an archive into a collection: each file becomes a document, only where they may edit. A file that cannot be imported (a name already taken, a place they may not edit) is skipped and reported; the rest is imported. | B5 | `legacy:server/routes/api.ts:572-608` |
| FR-B-15 | A link to a document keeps working after the document is renamed or moved. | B2 | owner (OQ-017) |
