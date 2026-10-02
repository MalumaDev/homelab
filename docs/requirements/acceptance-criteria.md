# Acceptance criteria

Status: Draft (G2), 2026-10-02. Area A: task-20, task-21. Area B: task-22.

[NR] Each criterion is `AC-<requirement>-<n>` and names the requirement it verifies; at G5 each one
has a test named after it (`test_ac_…`, AGENTS.md §12.1).

## A. Access

**AC-A-01-1 (FR-A-01)** Given no session, when a member opens any page, then they are sent to the
OIDC provider with an authorisation code request that carries a PKCE challenge, a state and a nonce.

**AC-A-01-2 (FR-A-01)** Given the system, when anyone looks for another way to sign in (a password
form, a built-in account), then there is none.

**AC-A-02-1 (FR-A-02)** Given two different standards-compliant OIDC providers, when the system is
configured for each in turn, then members sign in through either with no code change.

**AC-A-03-1 (FR-A-03)** Given a provider that sends no display name and no username, when a member
signs in, then their e-mail is shown as their name; with no e-mail either, their subject.

**AC-A-03-2 (FR-A-03)** Given a member removed from a group at the provider, when they next sign
in, then they no longer have the access that group gave.

**AC-A-04-1 (FR-A-04)** Given a session older than its configured time, when the member makes a
request, then they are asked to sign in again.

**AC-A-04-2 (FR-A-04)** Given a sign-in started from a document's page, when it completes, then the
member is on that page; given a return address outside the system, then they are on the home page.

**AC-A-05-1 (FR-A-05)** Given a signed-in member, when they sign out, then their next request is
treated as having no session, and no request is sent to end the provider's session.

**AC-A-06-1 (FR-A-06)** Given a member of the administrator group, when they open a document whose
permissions name neither them nor their groups, then they can read and edit it.

**AC-A-06-2 (FR-A-06)** Given a member outside the administrator group, when they call an
administration function, then it is refused.

**AC-A-07-1 (FR-A-07)** Given a collection where every member may read and one group may edit, when
a member outside that group opens a document that sets no permissions, then they can read it and
cannot edit it.

**AC-A-08-1 (FR-A-08)** Given a document that sets no permissions inside a folder that lets only
group G read, when a member outside G opens it, then it is refused.

**AC-A-09-1 (FR-A-09)** Given a folder that lets group G only read, when an editor sets its child
document to let G edit, then the setting is refused.

**AC-A-09-2 (FR-A-09)** Given a member allowed to read a document but not one of its ancestors,
when they open the document, then it is refused.

**AC-A-10-1 (FR-A-10)** Given a member who may only read a document, when they comment on it, then
the comment is saved; when they save a change to it, then it is refused.

**AC-A-11-1 (FR-A-11)** Given a document a member may not read, when they browse the tree, search
for a word of its title or body, list notifications, export its collection or ask through the MCP
server, then it appears in none of them.

**AC-A-11-2 (FR-A-11)** Given a document a member may not read, when they call the API or open a
real-time editing connection for it directly, then the server refuses it.

**AC-A-12-1 (FR-A-12)** Given a member who may read but not edit a document, when they change its
permissions, then it is refused.

**AC-A-13-1 (FR-A-13)** Given a member who may only read a document, when they open it, then no
editing, permission, sharing, move or delete control is shown.

**AC-A-14-1 (FR-A-14)** Given a member who cannot read a document, when they ask for access with a
note, then every administrator receives a notification with the document, the member and the note.

**AC-A-14-2 (FR-A-14)** Given a note longer than 200 characters, when the request is sent, then
only its first 200 characters are kept.

**AC-A-15-1 (FR-A-15)** Given an editor, when they create a share link for a document twice, then
both times they get the same link.

**AC-A-15-2 (FR-A-15)** Given a member who may only read a document, when they create a share link
for it, then it is refused.

**AC-A-16-1 (FR-A-16)** Given a share link, when someone without a session opens it, then they see
the document's title and content, and not its children, comments, history or editing controls.

**AC-A-16-2 (FR-A-16)** Given share links, when their tokens are inspected, then each has at least
160 random bits.

**AC-A-17-1 (FR-A-17)** Given a revoked share link, or the link of a deleted document, when someone
opens it, then they are told the share no longer exists, and see nothing of the document.

**AC-A-18-1 (FR-A-18)** Given share links created by two members, when one lists theirs, then they
see only their own, with document, date and views; when an administrator lists them, then they see
both.

## B. Organising content

**AC-B-01-1 (FR-B-01)** Given an administrator, when they create a collection with git storage and
default permissions, then it appears for the members those permissions allow; given a member who is
not an administrator, then creating one is refused.

**AC-B-01-2 (FR-B-01)** Given a collection, when anyone tries to change its storage, then there is
no way to do so.

**AC-B-02-1 (FR-B-02)** Given a deployment configured with git collections only and no database,
when members create, edit and read documents, then everything works.

**AC-B-03-1 (FR-B-03)** Given a document, when an editor creates a document under it, then the new
one is shown as its child, and the first one can still be opened as a document.

**AC-B-04-1 (FR-B-04)** Given a member who may only read a folder, when they create a document in
it, then it is refused; given a collection whose top level they may not edit, then creating there
is refused.

**AC-B-04-2 (FR-B-04)** Given a title made only of spaces and no template, when a document is
created, then it is refused.

**AC-B-05-1 (FR-B-05)** Given a folder with children, when an editor moves it under another folder
they may edit, then its children move with it; when they move it into one of its own children,
then it is refused.

**AC-B-05-2 (FR-B-05)** Given a destination the editor may only read, when they move a document
there, then it is refused.

**AC-B-06-1 (FR-B-06)** Given three children ordered C, A, B by an editor, when another member opens
the folder, then they see C, A, B.

**AC-B-07-1 (FR-B-07)** Given a trashed document, when a member who may read it browses the tree,
then it is not there, and it is in their trash list; when an editor restores it, then it is back in
the tree where it was.

**AC-B-07-2 (FR-B-07)** Given an archived document, when a member who may read it opens their
archive list, then it is there; when a member who may not read it does, then it is not.

**AC-B-08-1 (FR-B-08)** Given a document in the trash with a share link, when an editor deletes it,
then it, its history and its share link can no longer be opened, by link, search, history or export.

**AC-B-08-2 (FR-B-08)** Given a document that is not in the trash, when an editor deletes it
permanently, then it is refused.

**AC-B-09-1 (FR-B-09)** Given a folder with children, when an editor trashes it, then the children
leave the tree with it; when they restore it, then the children come back with it.

**AC-B-10-1 (FR-B-10)** Given tags on documents a member may read and on one they may not, when the
member lists the tags in use, then they see the first ones and not those only on the other.

**AC-B-11-1 (FR-B-11)** Given a document created from a template, when the template is changed
afterwards, then the document stays as it was.

**AC-B-12-1 (FR-B-12)** Given a member who may only read a collection, when they create, change or
delete one of its templates, then it is refused.

**AC-B-13-1 (FR-B-13)** Given a collection with a document the member may not read and one in the
trash, when they export it, then the archive holds every other document as a markdown file with its
metadata, in the tree's folders, and neither of those two.

**AC-B-14-1 (FR-B-14)** Given an export of a collection, when it is imported into an empty
collection, then the same documents, tree and metadata are there.

**AC-B-14-2 (FR-B-14)** Given an archive with one file whose name is taken and one under a folder the
member may not edit, when they import it, then those two are skipped and reported, and the others
are imported.

**AC-B-15-1 (FR-B-15)** Given a link to a document, when the document is renamed and then moved,
then the link still opens it.
