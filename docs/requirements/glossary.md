# Glossary

Status: Approved by the owner (G2), 2026-10-03. Task: task-28.

The terms of the new system, used by every requirement. It replaces
[domain-model.md](../discovery/domain-model.md), which keeps the legacy project's terms, as the
glossary (AGENTS.md §7.2). Where the legacy word differs, it is given.

| Term | Meaning | Legacy term |
|---|---|---|
| Workspace | One deployment and everything in it; one team per deployment (ASM-002). | Workspace |
| Member | A person signed in through the team's OIDC provider or with a local account (FR-A-01). | User |
| Local account | A username and password the system keeps for a member, made by an administrator, with the groups they gave it (FR-A-21). | Built-in account |
| Group | A group the provider reports for a member; used for permissions and mentions. | Group |
| Administrator | A member of the configured administrator group (FR-A-06). | Admin |
| Reader | A member who may read a document but not edit it; a reader may comment (FR-A-10). | — |
| Editor | A member who may edit a document; editing includes reading (FR-A-10). | — |
| Agent | An AI client working through the MCP server with a member's token; its changes are its own, for that member (FR-G-07, FR-G-09). | — |
| Local mode | The system run by the desktop app on one person's computer, with no server and no sign-in, that person its only member (FR-G-23). | — |
| Connection | A server the desktop app opens in a view of its own, with its own sign-in, or local mode (FR-G-26). | — |
| Collection | A top-level set of documents with its storage and default permissions (FR-B-01). | Kind |
| Personal collection | A collection a member creates for themselves, private to them and to the members and groups they invite, administrators included (FR-B-16, FR-A-19). | — |
| Emergency access | An administrator's time-limited, read-only, audited opening of a personal collection, with a reason the owner is told (FR-A-20). | — |
| Storage | Where a collection's documents live: a git repository or the database. | Backend |
| Document | A page of content in a collection; it may hold child documents (FR-B-03). | Item |
| Folder | A document seen as the parent of others; not a separate kind of thing. | Folder |
| Permissions | Who may read and who may edit a collection or a document; inherited, only ever narrowed (FR-A-07 to FR-A-09). | ACL |
| Version | One recorded state of a document, with its author and date; a commit in git storage (FR-D-01). | Revision |
| Overlapping change | A change merged into a paragraph that someone else also changed in the meantime; the member is told and can undo it (FR-C-06). There are no blocking conflicts: changes always merge (decision-2). | Conflict |
| Offline set | The documents available to a member without a connection (FR-C-13). | — |
| Attachment | An image or file added to a document (FR-C-10). | Upload |
| Comment | A note on a passage or on a whole document, with replies and reactions (FR-E-01). | Comment |
| Mention | `@member` or `@group` in a comment or a document, which notifies (FR-E-06). | Mention |
| Notification | A message to one member about a mention, a comment, a new version or an access request (FR-E-07). | Notification |
| Subscription | A member's request to be notified of a document's new versions (FR-E-10). | Subscription |
| Pin | A document a member keeps on their home (FR-E-12). | Pin |
| Template | A starting title, body and metadata for new documents of a collection (FR-B-11). | Template |
| Archive | Where documents no longer current are kept, out of the tree, restorable (FR-B-07). | Archived status |
| Trash | Where removed documents wait before permanent deletion, restorable (FR-B-07, FR-B-08). | Trashed status |
| Share link | A public address showing one document, read-only, without sign-in (FR-A-16). | Share link |
| Binding | The link between a collection, or a document's subtree, and an external git repository (FR-G-01). | Binding |
| MCP token | A member's personal token, read-only or read-and-write, with which an agent connects (FR-G-10). | MCP token |
| Audit | The record of who did what, when, with what outcome (FR-D-07, FR-D-08). | Audit log |
| Access request | A member's request to be given access to a document (FR-A-14). | Access request |
