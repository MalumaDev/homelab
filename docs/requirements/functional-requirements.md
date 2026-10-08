# Functional requirements

Status: Approved by the owner (G2), 2026-10-03. Area A: task-20, task-21. Area B: task-22. Area C: task-23. Area D: task-24. Area E: task-25. Area F: task-26. Area G: task-27.

[NR] What the system does, by area of [scope.md](scope.md) (`FR-<area>-##`, AGENTS.md §10). The
*Capabilities* column is the scope capability a requirement serves; *Source* is its provenance.
Acceptance criteria: [acceptance-criteria.md](acceptance-criteria.md). Terms:
[glossary.md](glossary.md).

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
| FR-A-06 | Administrators are the members of the configured administrator group. An administrator may read and edit every document and administer the system, except the documents of personal collections (FR-B-16), which they read only through emergency access (FR-A-20). | A2 | LD-004, owner, 2026-10-05 (OQ-032) |
| FR-A-07 | Each shared collection gives three roles, each to every member or to a list of groups and members: reader, who reads and comments (FR-A-10); writer, who also creates, edits, moves, orders, archives and trashes documents and narrows their permissions (FR-A-12); collection administrator, who also assigns these roles, renames the collection and changes its description, and lists and revokes every public link to its documents. A shared collection always has a collection administrator: while it has none, the system's administrators are. Creating and deleting a collection and binding it to git stay with the system's administrators (FR-B-01, FR-G-01). | A3 | CON-005, LD-005, owner (2026-10-07, roles) |
| FR-A-08 | A document may set its own read and edit permissions, each as every member or a list of groups and members (the reader and writer roles of FR-A-07). Where it sets none, it inherits its parent's, up to the collection's. | A3 | CON-005 |
| FR-A-09 | Permissions only narrow: a member may read a document only if the collection and every ancestor allow them to read it, and may edit it only if they all allow them to edit. A document's settings never give more than its parent gives. | A3 | CON-005, OQ-006 |
| FR-A-10 | Edit includes read. Read includes commenting. | A3 | CON-005, CON-010 |
| FR-A-11 | Every way in (the interface, the API, real-time editing, the MCP server, search, notifications, export) checks permissions on the server. A member never receives the title, content or existence of a document they may not read. | A3 | CON-005, LD-011 |
| FR-A-12 | A member who may edit a document may change its permissions, within the limits of FR-A-09. A collection administrator may change any in their collection, and an administrator any. | A3 | LD-005, owner (OQ-013) |
| FR-A-13 | The interface offers only what the member may do: a reader sees no editing controls. | A3 | CON-005 |
| FR-A-14 | A member who cannot read a document can ask for access to it, with an optional note of at most 200 characters. Every administrator is notified, and grants it by changing the document's permissions. | A4 | `legacy:server/routes/api.ts:613-636` |
| FR-A-15 | A member who may edit a document can create a public share link for it. A document has at most one link: asking again returns the same one. | A5 | LD-012, owner (OQ-014) |
| FR-A-16 | A share link shows that one document, read-only and without sign-in: not its children, comments or history. Its token is random, at least 160 bits, and cannot be guessed from the document. | A5 | LD-012 |
| FR-A-17 | A share link is revoked by a member who may edit the document, by a collection administrator of its collection, or by an administrator, and is revoked when the document is deleted. A revoked link shows that the share no longer exists. | A5 | `legacy:server/routes/api.ts:249-259`, `:651-660` |
| FR-A-18 | Members list the share links they created, with each link's document, creation date and number of views; collection administrators list every link to their collection's documents, and administrators every link. | A5 | `legacy:server/routes/api.ts:662-690` |
| FR-A-19 | The owner of a personal collection invites members or groups to read it or to edit it. An invitation to a member gives access once they accept it. An invitation to a group gives access at once to its members, present and future, as other group permissions do; a member who leaves the group loses that access from their next sign-in (FR-A-03). Any member may leave a personal collection they were given, and no longer sees it. The owner withdraws an invitation or an access at any time. A personal collection is never opened to every member at once. | A6 | owner, 2026-10-05 (OQ-032) |
| FR-A-20 | An administrator opens a personal collection only through emergency access: they choose it from a list that shows only each collection's owner, name and number of members with access, give a reason, and read it, without editing, for a configured time (1 hour by default). The start with its reason, and every document opened, are audited; the owner is notified with the reason. | A6 | owner, 2026-10-05 (OQ-032) |

## B. Organising content

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-B-01 | An administrator creates a collection with a name, its storage (a git repository or the database) and its default permissions (FR-A-07). The storage is chosen at creation and does not change. | B1 | LD-006, `legacy:server/routes/api.ts:762-768` |
| FR-B-02 | A git collection's content lives entirely in its repository: every document as a markdown file, with its stable identifier (FR-B-15), title, place in the tree, order, tags and status in the file's metadata, and its history as commits. The repository can be read and browsed on its own, without the system or any database. What is outside the documents (permissions, comments, notifications, tokens, settings, the audit) is kept in the system's database, never in the repository. | B1 | LD-006, owner 2026-10-03 (decision-3) |
| FR-B-03 | Documents form a tree in their collection: any document can hold child documents. | B2 | `legacy:shared/types.ts:30-41` |
| FR-B-04 | A member creates a document at the collection's top level or under a document only where they may edit (FR-A-09). A new document has a title, and starts empty or from a template (FR-B-11). | B2 | `legacy:server/routes/api.ts:104-128` |
| FR-B-05 | An editor renames a document, and moves it with its children elsewhere in the same collection where they may also edit. A document cannot be moved into itself or its own children. | B2 | `legacy:server/routes/api.ts:195-216` |
| FR-B-06 | An editor sets the order of the children of a document, or of the collection's top level; the order is kept for every member. | B2 | `legacy:server/routes/api.ts:261-276` |
| FR-B-07 | An editor archives a document, or moves it to the trash; both hide it from the tree, and both can be undone. Each member lists the archived and the trashed documents they may read. | B3 | LD-009, `legacy:server/routes/api.ts:503-545` |
| FR-B-08 | An editor deletes a document permanently from the trash. A deleted document, its history and its share link are no longer reachable in the system. | B3 | LD-008, LD-009 |
| FR-B-09 | Archiving, trashing and deleting a document apply to its children too, and undoing them restores them too. | B3 | owner (OQ-015) |
| FR-B-10 | An editor adds tags, free short texts, to a document. Each member can list the tags in use on the documents they may read. A tag has a colour, the same wherever it shows: a new tag gets one from its name, and an editor may change it. | B4 | `legacy:server/routes/api.ts:723-725` |
| FR-B-11 | A template is a named starting title, body and metadata for one collection. Creating a document from it copies them; later changes to the template do not change the document. | B4 | `legacy:server/data/templates.ts:8-35` |
| FR-B-12 | Templates are created, changed and deleted by the collection's editors and by administrators. | B4 | owner (OQ-016) |
| FR-B-13 | A member exports a collection as one archive of markdown files with their metadata, in the tree's folder structure. It holds only the documents they may read, and nothing from the trash. | B5 | `legacy:server/routes/api.ts:553-570` |
| FR-B-14 | A member imports such an archive into a collection: each file becomes a document, only where they may edit. A file that cannot be imported (a name already taken, a place they may not edit) is skipped and reported; the rest is imported. | B5 | `legacy:server/routes/api.ts:572-608` |
| FR-B-15 | A link to a document keeps working after the document is renamed or moved. | B2 | owner (OQ-017) |
| FR-B-16 | Every member creates personal collections, with a name, stored in the database or in a git repository they bind with their own credentials (FR-G-01, FR-G-18). Its creator is its owner and, until they invite others (FR-A-19), its only member; administrators do not see its documents (FR-A-06). When creating one, the member is told that it is private within the system, not from whoever runs the server. | B6 | owner, 2026-10-05 (OQ-032) |
| FR-B-17 | An administrator gives a personal collection to another member, never to themselves, or archives it, without reading its documents, and gives a reason. The action is audited with the reason, and the owner and the new owner are notified. | B6 | owner, 2026-10-05 (OQ-032) |
| FR-B-18 | A document's title has 1 to 100 characters, spaces at either end removed. A longer one is refused with the limit stated; while typing, the member sees how many characters are left once fewer than 20 remain. | B2 | Owner, 2026-10-06 (design iteration, step 2) |
| FR-B-19 | A collection may have a description, written with the editor's formatting (FR-C-01) and kept as markdown, shown at the top of the collection's page. Its collection administrators (FR-A-07), or for a personal collection its owner, write and change it. | B1 | Owner, 2026-10-07 (design iteration, step 4) |
| FR-B-20 | An editor sets an icon for a document, and a collection administrator (or a personal collection's owner) for a collection: one of the product's icons (every Lucide icon), found by its English name or keywords, with no colour behind it by default or in one of eight colours; or, where an administrator has turned emoji on (off by default), an emoji found by name in the member's language, drawn from one open emoji set so that it looks the same on every device, with the attribution its licence asks for; or none, in which case a document shows a page icon, a document with children a folder icon. The product's own interface still uses no emoji (decision-17). The icon shows wherever the document or collection is listed or open: the tree, lists, search results and the page title. In a git collection it is kept in the file's metadata (FR-B-02). | B2 | Owner, 2026-10-07 (design iteration, step 4); icons searched in English only, every Lucide icon offered (owner, 2026-10-08) |
| FR-B-21 | The owner of a personal collection, and only they, asks the administrators to make it shared. Every administrator is told; one approves or declines it, and the owner is told the answer. Once approved, the collection is shared: its owner becomes its collection administrator, each invitation becomes the same role (read to reader, edit to writer; a member's still unanswered invitation is dropped), and the system's administrators see it as any shared collection. It does not go back to personal. | B6 | owner, 2026-10-07 |
| FR-B-22 | Each member orders the collections in their sidebar, shared and personal apart, by moving one up or down or by dragging it by its handle; the order is theirs alone and changes no other member's. A collection they have not placed comes after those they have. The order inside a collection, its documents and their children, stays shared (FR-B-06). | B2 | Owner, 2026-10-08; dragging by a handle, owner, 2026-10-08 |
| FR-B-23 | An editor drags a document by its handle, never by the rest of its row, to reorder it among its siblings (FR-B-06) or to move it with its children under another document or the collection's top level where they may edit (FR-B-05). A move to another parent is confirmed first, the destination named; reordering among the same siblings is not. Moving from the item menu stays possible. | B2 | Owner, 2026-10-08 |

## C. Writing

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-C-01 | The editor offers headings, paragraphs, bold, italic, underline, strike-through, superscript, subscript, text colour, highlight, indent and alignment, bulleted, numbered and nested task lists, tables, code blocks with syntax highlighting, links, callouts, footnotes and mentions (E2). | C1 | `legacy:shared/content-extensions.ts:18-254` |
| FR-C-02 | A document's content is stored as markdown with its metadata. Saving and loading it again loses nothing that the editor can express. In a git collection the files are plain markdown that can be read and changed outside the system. | C1 | LD-006, `legacy:tests/markdown-roundtrip.test.ts` |
| FR-C-03 | In every collection, git or database, several members and agents edit the same document at the same time; each sees the others' changes within a second, and nobody's change is lost. | C2 | LD-007, CON-008, owner (OQ-019) |
| FR-C-04 | While editing together, each participant sees who else is in the document and where they are, with agents shown as agents. | C2 | `legacy:client/components/editor/CollabBlockEditor.tsx:66-68`, CON-009 |
| FR-C-05 | Changes made in real-time editing are kept continuously, with no save button, and are in the history (D1); in a git collection they are recorded as commits. | C2 | `legacy:BUILD_PLAN.md`, phase 5, owner (OQ-019) |
| FR-C-06 | Changes made offline (FR-C-08), and changes made to a git collection's files outside the system, are merged into the document automatically; nothing is held back or lost. Where such a change touched a paragraph that someone else changed in the meantime, the member who made it is told, is shown the difference with the previous version, and can undo either change from the history (FR-D-04, FR-D-05). | C3 | LD-007, owner (OQ-019), decision-2 |
| FR-C-07 | When the connection drops, a member keeps reading the documents available offline (FR-C-13), and editing those of them they may edit. Their changes are kept on the device and sent when it returns. | C4 | CON-003 |
| FR-C-08 | When the connection returns, offline changes are sent and merged with the others' as in FR-C-06, without asking; the member is told of any paragraph both they and someone else changed. | C4 | CON-003, decision-2 |
| FR-C-09 | The interface always shows whether the document is saved, being sent, or kept offline waiting for the connection. | C4 | CON-003 |
| FR-C-10 | An editor attaches images and other files to a document, each up to a configured size (10 MB by default), and sets an image as its cover. Images are shown in the document; other files are offered for download, never run or shown inline. | C5 | `legacy:server/routes/api.ts:443-457`, owner (OQ-018) |
| FR-C-11 | An attachment is shown only to those who may read its document, and to the viewers of the document's share link (FR-A-16). It is never served without that check. | C5 | KP-006, FR-A-11 |
| FR-C-12 | Permissions are checked when a real-time editing connection opens and for every change it sends: a member whose edit permission is removed can no longer change the document. | C2 | `legacy:server/hocuspocus-server.ts:86-87`, CON-005 |
| FR-C-14 | A member may mark the device they use as shared, when signing in or in their settings: nothing is then kept on it offline (no offline set, no saved lists). On any device, signing out removes everything the system kept on it for that member, online or offline. | C4 | owner (OQ-031), decision-14 |
| FR-C-15 | Every emoji the system shows in what members and agents write (titles, names, document text, comments, reactions, tags) is drawn from the same open set as icon emoji (FR-B-20), so it looks the same on every device, whatever the emoji setting; it stays the same character, read aloud and copied as itself. The product's own words still use no emoji (decision-17). | C1 | Owner, 2026-10-08 (decision-20) |
| FR-C-13 | An administrator chooses which documents are available offline, as any combination of: those each member opened recently, those they pinned, every document they may edit, every document they may only read. The default is the documents opened recently and pinned. | C4 | owner (OQ-020) |

## D. History and audit

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-D-01 | Every document keeps a history of its versions, each with its date and its author: a member, or an agent with the member it acts for. In a git collection a version is a commit. | D1 | LD-008, CON-009 |
| FR-D-02 | While a document is edited in real time, a version is recorded at most every configured interval (5 minutes by default) and when the last participant leaves it, so the history stays readable. | D1 | `legacy:server/content/postgres-store.ts:8`, `:167-175` |
| FR-D-03 | Whoever may read a document may see its history and open any version; only an editor may restore one. | D1 | CON-005, `legacy:server/routes/api.ts:281-303` |
| FR-D-04 | A member sees the differences between any two versions of a document, or between a version and the current content. | D1 | `legacy:client/components/HistoryDialog.tsx:100` |
| FR-D-05 | Restoring a version records it as a new version: later versions stay in the history. | D1 | LD-008 |
| FR-D-06 | A document's history follows it when it is renamed or moved, in every storage. | D1 | LD-008, FR-B-15 |
| FR-D-07 | The audit records every sign-in and sign-out, every change to documents (create, new version, rename, move, archive, trash, restore, delete), to permissions, share links, attachments, templates and collections, every access request, export and import, and every administration action (git sync, SSH hosts, MCP tokens). | D2 | LD-013 |
| FR-D-08 | Each audit entry holds the time, the actor (a member, or an agent with the member it acts for), the action, its target and its outcome. It holds no document content, secret or token. | D2 | LD-013, CON-009, AGENTS.md §9 |
| FR-D-09 | An action that changes content or permissions is not carried out if its audit entry cannot be written. | D2 | owner (OQ-021) |
| FR-D-10 | Audit entries cannot be changed or deleted from the system. They are kept for a configured time (forever by default). | D2 | owner (OQ-022) |
| FR-D-11 | Administrators view the audit, filter it by actor (member or agent), document, action and date, and export it. | D2 | stakeholders.md, administrator |

## E. Working together

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-E-01 | Whoever may read a document comments on it: on a passage, or on the whole document; and replies to a comment, forming a thread. | E1 | CON-010, `legacy:shared/types.ts:73-83` |
| FR-E-02 | A member reacts to a comment with one of a fixed set (like, heart, celebrate, question), and takes the reaction back. Each comment shows its reactions and who gave them. | E1 | `legacy:shared/types.ts:68`, `:81` |
| FR-E-03 | A comment's author deletes it; an administrator deletes any comment. | E1 | `legacy:server/routes/api.ts:395-410` |
| FR-E-04 | A comment on a passage stays attached to it while the text around it changes; if the passage is removed, the comment stays on the document, marked as detached. | E1 | `legacy:shared/content-extensions.ts:49-50` (the anchor); keeping a detached comment is new |
| FR-E-05 | Writing `@` in a comment, or in a document, offers the members and groups by name; choosing one inserts a mention. | E2 | `legacy:server/data/mentions.ts:10-21` |
| FR-E-06 | A mention notifies the member mentioned, or every member of the group mentioned, as known from their last sign-in. A mention in a document notifies when it is added, not again on later versions. | E2 | `legacy:server/data/mentions.ts:1-2`, owner (OQ-023) |
| FR-E-07 | A member is notified when they are mentioned, when someone comments on a document they commented on, when a document they subscribe to gets a new version by someone else, and, if they are an administrator, of access requests (FR-A-14). Changes by agents are shown as the agent's. | E3 | `legacy:server/routes/api.ts:154-168`, `:367-390`, CON-009 |
| FR-E-08 | A notification is sent only to members who may read its document when it is sent; it holds the document's title and at most 200 characters of the comment or change. | E3 | KP-007, FR-A-11 |
| FR-E-09 | A member lists their notifications, newest first, sees how many are unread, and marks one or all as read. The latest 200 per member are kept. | E3 | `legacy:server/data/notifications.ts:7`, `legacy:server/routes/api.ts:416-424` |
| FR-E-10 | A member subscribes to a document they may read, and unsubscribes. | E3 | `legacy:server/routes/api.ts:482-498` |
| FR-E-11 | Notifications are shown in the system only. Who is notified of what (FR-E-07, FR-E-08) does not depend on how a notification is delivered, so that e-mail or chat can be added later. | E3 | LD-010, CON-012 |
| FR-E-12 | A member pins documents and unpins them; their pins are theirs alone. | E4 | `legacy:server/data/pins.ts` |
| FR-E-13 | A member's home shows their pinned documents, the 30 they viewed most recently and those they created, leaving out any they may no longer read. | E4 | `legacy:server/data/recent-views.ts:9`, legacy commit `f07f4261` |
| FR-E-14 | A member's home is headed by a greeting with their name, after the time of day on their device (morning, afternoon, evening, night), in their language; its wording varies from day to day. | E4 | Owner, 2026-10-07 (design iteration, step 3) |
| FR-E-15 | Selecting a member or an agent wherever one is shown (among those present in a document, as a comment's author, in a mention, in a list of people) shows their card: name, e-mail, groups and role in the current collection; for an agent, the member it acts for and whether its token only reads or also writes (FR-G-10). A card shows nothing of what the viewer may not read. | E2 | Owner, 2026-10-07 (design iteration, step 4) |

## F. Finding

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-F-01 | A member searches the titles, bodies and tags of every document they may read, in every collection and synced repository, and nothing else (FR-A-11). Documents in the trash are not found; archived ones are, marked as archived. | F1 | LD-011, `legacy:server/search.ts:15-50` |
| FR-F-02 | Search ignores case and accents, and finds the forms of a word (singular and plural, verb forms) in Italian and in English text. | F1 | `legacy:server/search.ts:127`, CON-007, owner (OQ-025) |
| FR-F-03 | Results are ranked by relevance; each shows the document's title, its collection, the date of its last change and a passage with the words found highlighted. | F1 | `legacy:server/search.ts:11`, `:139` |
| FR-F-04 | A member narrows a search to one collection, to one tag, or to the documents they created; with no words, these filters alone list documents. | F1 | `legacy:server/search.ts:79-91`, `legacy:server/routes/api.ts:714-721` |
| FR-F-05 | A document changed or created is found by search within a few seconds. | F1 | CON-008 |
| FR-F-06 | The tree of each collection shows the documents the member may read, in the order set by its editors (FR-B-06); the member opens and folds its branches. | F2 | `legacy:client/components/TreeView.tsx` |
| FR-F-07 | A document shows its place in the tree (breadcrumbs), the outline of its headings, which jump to each heading, and links to the previous and next document at its level. | F2 | legacy commits `0c955950`, `5bbe23bd`, `legacy:client/pages/DocView.tsx:494-495` |
| FR-F-08 | A command palette, opened from the keyboard, finds documents by title and runs the main actions. | F2 | `legacy:client/components/CommandPalette.tsx` |
| FR-F-09 | A member finds words in the open document; an editor also replaces them. | F2 | legacy commit `d3c85f31` |
| FR-F-10 | A member chooses a compact or a comfortable layout; the choice is remembered for them. | F2 | legacy commit `0c955950`, `legacy:client/components/AppShell.tsx:442` |
| FR-F-11 | In the tree, a title too long for its width stays on one line, cut with an ellipsis, and scrolls to show its end while the member points at it or moves the keyboard focus to it; a member who asked for reduced motion sees it whole instead. A member may choose to have titles wrap; the choice is remembered for them. | F2 | Owner, 2026-10-06 (design iteration, step 1) |
| FR-F-12 | A member chooses a light or a dark interface, or the setting of their device; the choice is remembered for them. | F2 | Owner, 2026-10-06 (OQ-033) |

## G. Integrations and administration

| ID | Requirement | Capabilities | Source |
|---|---|---|---|
| FR-G-01 | An administrator binds a shared git collection, or one document's subtree in a shared collection, to a branch of an external git repository, optionally to one of its subfolders (`docs/` unless another is given); the owner of a personal collection binds it, or a subtree in it, the same way. Bindings do not nest. Whoever may bind a part changes the binding's repository, branch, subfolder and credential, or removes the binding of a subtree, whose documents then stay in the system; a git collection keeps its repository (FR-B-01). | G1 | LD-015, `legacy:BUILD_PLAN.md`, phase 14 |
| FR-G-02 | Every version recorded in a bound part (FR-D-01) is pushed to the repository, with the member or agent as author. | G1 | `legacy:server/content/git-store.ts:197-209`, CON-009 |
| FR-G-03 | Changes made in the repository are brought in on a call from the git host, authenticated by a secret of that binding, and on the request of any member who may read the bound part; one check runs at a time for a binding, and a new one starts no sooner than a minute after the last. They never overwrite local work: they are merged as in FR-C-06. | G1 | `legacy:server/routes/api.ts:808-826`, LD-015, decision-2 |
| FR-G-04 | A binding connects over HTTPS with a token or over SSH with a key. Credentials are encrypted at rest and never returned by the system once set. A binding uses one credential that whoever sets it may use (FR-G-18), or each member's own with that one as fallback. | G1 | LD-015, `legacy:BUILD_PLAN.md`, phase 14 |
| FR-G-05 | An SSH host is used only after an administrator has reviewed its fingerprint and approved it; an unknown or changed host key stops the connection. | G1 | LD-015, `legacy:server/content/ssh-host-keys.ts` |
| FR-G-06 | Permissions apply across a binding as anywhere else (FR-A-09), and a bound subtree is found by search (FR-F-01). | G1 | `legacy:server/content/binding-store.ts`, LD-015 |
| FR-G-07 | An MCP server lets an agent, with a member's token, list collections, search, read the tree, read documents and their comments, and create documents, change their content and comment, all within that member's permissions. | G2 | LD-016, CON-003, owner (OQ-026) |
| FR-G-08 | Agents connect to the MCP server over the network, from any machine, with a token (FR-G-10). | G2 | CON-003, owner (OQ-027) |
| FR-G-14 | An agent learns what it may do from the MCP server itself: the server offers only the tools its token allows, each described with its purpose and inputs; reading a document says whether the agent may change it and comment on it; a refused request says why, in words the agent can act on. | G2 | owner, 2026-10-03 |
| FR-G-15 | For each git binding, an administrator may have the system write into the bound folder an MCP client configuration (the server's address, the token read from an environment variable, no secret) and a short instructions file saying that comments and permissions live in the system and how to reach them by document identifier. Off by default. | G1, G2 | owner, 2026-10-03 |
| FR-G-17 | A bound part is marked "git" wherever it is listed or open. Selecting the mark shows its repository, branch and when changes were last brought in; to an administrator it also shows the subfolder, the kind of credential (never its value), the last push, the last call from the git host and the last error. Everyone who sees the mark may bring changes in now, within the limits of FR-G-03. | G1 | Owner, 2026-10-07 (design iteration, step 4) |
| FR-G-18 | A member keeps their own git credentials in the system, HTTPS tokens and SSH keys, each with a name. Only they may use one, unless they share it with groups or members they choose; by default it is shared with no one. They rename, share, stop sharing and delete their own; deleting one stops the bindings that use it, which are listed first. No one, its owner included, sees a credential's value once it is set (FR-G-04). | G1 | Owner, 2026-10-07 (design iteration, step 5) |
| FR-G-19 | An administrator sets the name the system shows (homelab by default), for instance the organisation's, and an image as its logo. Both show in the sidebar, the browser tab, the sign-in page and public pages. | G4 | Owner, 2026-10-07 (design iteration, step 5) |
| FR-G-09 | Every change an agent makes is recorded and shown as the agent's, with the member it acts for (FR-D-01, FR-D-08). | G2 | CON-009 |
| FR-G-10 | A member creates personal MCP tokens, each with a name and either read access or read and write access, sees when each was last used, and revokes any of them. A token is shown once, when created, and is stored only as a hash. | G3 | LD-016, `legacy:server/data/mcp-tokens.ts:1-25`, owner (OQ-026) |
| FR-G-11 | An administrator lists the members known to the system and the groups they belong to, as the provider last reported them; members and groups are managed at the provider, not in the system. | G4 | `legacy:server/routes/api.ts:754-756`, CON-006 |
| FR-G-12 | An administrator lists and changes the collections: their names, their roles (FR-A-07, FR-B-01) and their git bindings (FR-G-01). | G4 | `legacy:server/routes/api.ts:758-799`, `legacy:client/pages/AdminPage.tsx` |
| FR-G-13 | Every text of the interface exists in Italian and English. English is the default; a member chooses their language, and the choice is remembered. | G5 | CON-007 |
| FR-G-16 | An administrator sets the interface's accent colour for the whole system, one for the light and one for the dark interface. A colour whose contrast fails WCAG 2.2 AA (NFR-020) on a surface it is used on is refused, with the measured ratio. | G4 | Owner, 2026-10-06 (OQ-033) |
