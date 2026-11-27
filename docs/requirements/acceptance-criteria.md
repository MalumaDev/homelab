# Acceptance criteria

Status: Approved by the owner (G2), 2026-10-03. Area A: task-20, task-21. Area B: task-22. Area C: task-23. Area D: task-24. Area E: task-25. Area F: task-26. Area G: task-27.

[NR] Each criterion is `AC-<requirement>-<n>` and names the requirement it verifies; at G5 each one
has a test whose name starts with its ID (AGENTS.md §12.1).

## A. Access

**AC-A-01-1 (FR-A-01)** Given no session, when a member opens any page, then they are sent to the
OIDC provider with an authorisation code request that carries a PKCE challenge, a state and a nonce.

**AC-A-01-2 (FR-A-01)** Given only the OIDC provider switched on, when anyone looks for another way to
sign in (a password form, a local account), then there is none; given only local accounts switched on,
then the sign-in page offers no provider.

**AC-A-02-1 (FR-A-02)** Given two different standards-compliant OIDC providers, when the system is
configured for each in turn, then members sign in through either with no code change.

**AC-A-02-2 (FR-A-02)** Given both ways switched on, when a member opens the sign-in page, then it offers
the provider and the password form, and a member of the provider and a local account each sign in and
work side by side; given neither switched on, then the system does not start.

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

**AC-A-06-3 (FR-A-06)** Given a personal collection, when an administrator lists collections, searches,
exports, or opens one of its documents by its address, then they receive none of its documents.

**AC-A-07-1 (FR-A-07)** Given a collection where every member may read and one group may edit, when
a member outside that group opens a document that sets no permissions, then they can read it and
cannot edit it.

**AC-A-07-2 (FR-A-07)** Given a writer of a shared collection, when they assign a role or rename the
collection, then it is refused; when a collection administrator does, then it is done and recorded in the
audit.

**AC-A-07-3 (FR-A-07)** Given a shared collection whose only collection administrator is removed, when a
writer tries to assign a role, then it is refused, and a system administrator can.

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

**AC-A-14-1 (FR-A-14)** Given a member who cannot read a document of a shared collection, when they ask for
access with a note, then the collection's administrators receive a notification with the document, the member
and the note, and no other system administrator; given a shared collection with no administrator of its own,
then every system administrator receives it.

**AC-A-14-2 (FR-A-14)** Given a note longer than 200 characters, when the request is sent, then
only its first 200 characters are kept.

**AC-A-14-3 (FR-A-14, FR-A-11)** Given a document a member may not read and one that does not exist, when
they open each, then both show the same screen without a title; when they ask for access to each, then both
answers are the same, and for the one that does not exist nobody is told. When they ask twice for the same
document, then one request is open.

**AC-A-14-4 (FR-A-14)** Given a document in a personal collection, when a member invited to none of it asks for
access, then its owner is told, and no administrator.

**AC-A-14-5 (FR-A-14)** Given an open request, when an administrator changes the document's permissions so that
its member may read it, then the request is closed and the member is told, with the document's link.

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

**AC-A-18-2 (FR-A-18)** Given share links to documents of two collections, when a collection administrator
of one lists the links, then they see and may revoke those of their collection only.

**AC-A-18-3 (FR-A-18)** Given a link to a document of a personal collection, when an administrator lists the links,
then it is not there; when the collection's owner lists them, then it is.

**AC-A-18-4 (FR-A-18, FR-A-20)** Given an administrator in emergency access to a personal collection, when they open
the emergency section, then they see that collection's links, with document, date and views; when they revoke one,
then it stops working, the revocation is audited and the owner is notified.

**AC-A-19-1 (FR-A-19)** Given an invitation to read a personal collection, when the invited member has
not accepted it, then they cannot see the collection; once they accept, they read and cannot edit;
once the owner withdraws the access, they cannot read.

**AC-A-19-2 (FR-A-19)** Given an invitation to a group, when a member of the group, or one who joins it
later, signs in, then they see the collection with no acceptance; when they leave the collection, then
they no longer see it.

**AC-A-19-3 (FR-A-19)** Given a member with access through a group invitation only, when they are
removed from the group at the provider, then from their next sign-in they cannot see the collection;
given a member also invited by name, then they keep that access.

**AC-A-19-4 (FR-A-19)** Given a personal collection, when its owner tries to give access to every member
at once, then there is no way to do so.

**AC-A-20-1 (FR-A-20)** Given an administrator asking for emergency access with no reason, then it is
refused; with a reason, they read the collection and cannot edit it, and after the configured time
they can no longer read it.

**AC-A-20-2 (FR-A-20)** Given emergency access, when the administrator opens two documents, then the
audit holds the start with its reason and both openings, and the owner has a notification with the
reason.

**AC-A-20-3 (FR-A-20)** Given an administrator with a document of the collection open through emergency
access, when the access is ended, or its time runs out, then within seconds the document's connection is
closed and nothing more of it reaches them.

**AC-A-21-1 (FR-A-21)** Given an administrator, when they make an account with a group offered from
those OIDC members signed in with, then its member signs in and reaches what that group gives; given
a member who is not an administrator, then making an account is refused, and nowhere can anyone make
one for themselves.

**AC-A-21-2 (FR-A-21)** Given a local account signed in with a document open, when an administrator
disables it, then its next request has no session, its open document closes within seconds, it cannot
sign in, and the audit holds the action without any password; once enabled, it signs in again.

**AC-A-21-3 (FR-A-21)** Given an administrator with a local account, when they disable their own account,
then it is refused and the account stays enabled; the Members and groups page offers them no such action.

**AC-A-22-1 (FR-A-22)** Given a password of 11 characters, or of 129, then it is refused; of 12, with
letters only, then it is accepted. Given a member changing their own password, then a wrong current one
is refused; with the right one, the new password signs in and the old one no more.

**AC-A-22-2 (FR-A-22)** Given a forgotten password, when an administrator sets a temporary one, then the
account's sessions end; at its next sign-in the member is asked for a new password before anything
else, and no answer, log line or audit entry ever holds either password.

**AC-A-23-1 (FR-A-23)** Given a new installation with local accounts and no administrator, when someone
makes the first account without the code from the log, or with a wrong one, then it is refused; with
the code, then the account is made in the administrator group; afterwards the page and the code are
refused.

**AC-A-24-1 (FR-A-24)** Given a local account, when 10 wrong passwords are given in a row, then for
15 minutes the right one is refused too, and the administrators are notified; after them, the right one
signs in. A username that does not exist gets the same answer as a wrong password.

## B. Organising content

**AC-B-01-1 (FR-B-01)** Given an administrator, when they create a collection with git storage and
default permissions, then it appears for the members those permissions allow; given a member who is
not an administrator, then creating one is refused.

**AC-B-01-2 (FR-B-01)** Given a collection, when anyone tries to change its storage, then there is
no way to do so.

**AC-B-02-1 (FR-B-02)** Given a git collection with nested documents, tags, an order, an archived
document and narrowed permissions, when its repository is cloned and opened with git and a text
editor alone, then every document, its identifier, title, tree place, order, tags, status and history
are there, readable; no permission, member identifier or comment is in any file or commit.

**AC-B-02-2 (FR-B-02)** Given a git collection's document holding an image and an attached file, when its
repository is cloned and the document's file opened in a markdown viewer, then the image shows and the file's
link opens it, both files of the repository.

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

**AC-B-05-3 (FR-B-05)** Given an editor of two shared collections, when they move a document with a child from one
to the other, then both are in the other collection, and a member who reads only the first no longer reads them;
given a personal collection as the source or the destination, or a destination the member may only read, then the
move is refused.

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

**AC-B-10-2 (FR-B-10)** Given a tag an editor coloured green, when any member sees it on any document or in a
filter, then it is green; given a new tag, then it has a colour without anyone choosing one.

**AC-B-11-1 (FR-B-11)** Given a document created from a template, when the template is changed
afterwards, then the document stays as it was.

**AC-B-11-2 (FR-B-11)** Given a template with coloured text, an image, tags and an icon, when an editor
creates a document from it with no title of their own, then the document has the template's title, text,
image, tags and icon.

**AC-B-11-3 (FR-B-11, FR-B-12)** Given a collection with templates, when a member looks at its tree, its archive
or trash, or exports it, then no template is among its documents; its templates are listed apart.

**AC-B-12-1 (FR-B-12)** Given a member who may only read a collection, when they create, change or
delete one of its templates, then it is refused.

**AC-B-13-1 (FR-B-13)** Given a collection with a document the member may not read and one in the
trash, when they export it, then the archive holds every other document as a markdown file with its
metadata, in the tree's folders, and neither of those two.

**AC-B-13-2 (FR-B-13, FR-B-14)** Given a collection whose documents link to one another, when it is exported,
then each link is a relative link between the archive's files; when the archive is imported into another
collection, then each link opens the document imported from the file it named.

**AC-B-14-1 (FR-B-14)** Given an export of a collection, when it is imported into an empty
collection, then the same documents, tree and metadata are there.

**AC-B-14-2 (FR-B-14)** Given an archive with one file whose name is taken and one under a folder the
member may not edit, when they import it, then those two are skipped and reported, and the others
are imported.

**AC-B-14-3 (FR-B-14, NFR-017)** Given an archive larger than the import size, when a member imports it, then it is
refused before it is sent, and the message names the limit; given an archive with a `..` name, a symbolic link or
overlapping entries, then it is refused whole and nothing is written.

**AC-B-15-1 (FR-B-15)** Given a link to a document, when the document is renamed and then moved,
then the link still opens it.

**AC-B-16-1 (FR-B-16)** Given any member, when they create a personal collection, then they are its only
member, it is stored in the database, and the creation screen says it is private within the system,
not from whoever runs the server.

**AC-B-17-1 (FR-B-17)** Given a personal collection, when an administrator gives it to themselves, or
gives no reason, then it is refused; when they give it to another member with a reason, then that member owns it, the administrator has
read none of its documents, the action is audited with its reason, and both members are notified.

**AC-B-17-2 (FR-B-17)** Given a personal collection with a share link, when an administrator archives it with a reason,
then it is in no sidebar, its owner reads it from their Archive page and cannot change it, and the link no longer
opens; when an administrator restores it with a reason, then its owner changes it again; both actions are audited with
their reasons and the owner is notified of each.

**AC-B-17-3 (FR-B-17)** Given a personal collection whose owner has a document open and has invited a
member, when an administrator archives it, then within seconds the owner's connection turns read-only and
they are told, nothing they type after is kept, and the owner can neither invite anyone nor withdraw the
invitation; when it is given to another member, the former owner's open connection closes.

**AC-B-21-1 (FR-B-21)** Given a personal collection, when a member who is not its owner asks to make it
shared, then it is refused; when its owner asks, then every administrator is told, and until one
answers the collection stays personal and no administrator reads it.

**AC-B-21-2 (FR-B-21)** Given a request approved by an administrator, then the collection is shared, its
owner is its collection administrator, a group invited to read is its reader role, a member who had
accepted an invitation to edit is a writer, the owner is told, and no way is offered to make it
personal again.

**AC-B-21-3 (FR-B-21)** Given a request, when an administrator declines it from the administration's
requests with a reason, then the collection stays personal and its owner is told the answer and the reason;
the owner may ask again.

**AC-B-21-4 (FR-B-21)** Given the approval on, as it is by default, when an owner asks, then the collection
stays personal until an administrator answers. Given an administrator who turns the approval off, then the change
is in the audit; when an owner then confirms, the collection is shared at once, as AC-B-21-2 describes, and every
administrator is told it was; a member who is not its owner is still refused.

**AC-B-22-1 (FR-B-22)** Given two members who read the same shared collections, when one puts the last
collection first, then it is first in their sidebar, and the other still sees the collections in their own order.

**AC-B-22-2 (FR-B-22)** Given a member's sidebar, when they drag a collection by its handle below another,
then it stays there for them; when they press and drag anywhere else on its row, then nothing moves.

**AC-B-23-1 (FR-B-23)** Given an editor who drags a document by its handle onto another document, when the
confirmation names that document and they cancel, then nothing moves; when they confirm, then the document
and its children are under it.

**AC-B-23-2 (FR-B-23)** Given an editor who drags a document by its handle between two of its siblings,
then it takes that place for every member, without a confirmation; given a member who may only read the
destination, then the drop is refused.

**AC-B-23-3 (FR-B-23)** Given an editor who drags a document into another shared collection, when the confirmation
shows, then it names the destination and warns that the people who may read it can change.

**AC-B-24-1 (FR-B-24)** Given a document using every element of FR-C-01 with an image, when a member exports it
as HTML and opens the file with no network, then every element shows as in the system, colours, alignment and
merged cells included, the image shows, and the file holds no script.

**AC-B-24-2 (FR-B-24)** Given a document, when a member prints it, then the pages hold its title and content only,
with no sidebar, toolbar or button, and every element visible.

**AC-B-24-3 (FR-B-24, FR-A-16)** Given a document with a text colour and merged cells, when someone opens its
share link, then the colour and the merged cells show.

**AC-B-24-4 (FR-B-24, FR-A-16)** Given a document being edited, when a member exports it or someone opens its
share link a moment after a change, then the change is in what they get.

**AC-B-18-1 (FR-B-18)** Given a member creating or renaming a document, when the title has 101 characters,
then it is refused with the limit of 100 stated, in the interface and in the API; when it has 100, it
is kept; when 85 are typed, the form shows that 15 are left.

**AC-B-19-1 (FR-B-19)** Given a collection without a description, when a reader opens it, then no empty
description is shown, and a collection administrator is offered to add one; given a description with a
heading and a list, then every member who may read the collection sees it formatted, and a writer cannot
change it.

**AC-B-20-1 (FR-B-20)** Given an editor who sets a blue rocket icon on a document, when any reader opens the
tree, then the document shows that icon; when a reader opens the document, then no control to change it is
offered.

**AC-B-20-2 (FR-B-20)** Given emoji turned off, when an editor opens the icon picker, then only the
product's icons are offered, and searching "rocket" finds the rocket among every Lucide icon; given emoji turned on by an
administrator, then an emoji tab is offered too, and a chosen emoji is drawn
the same on Windows, Android and Apple devices.

**AC-C-15-1 (FR-C-15)** Given a document titled "Launch 🚀", when members open it on Windows, Android and Apple
devices, then the rocket in the tree and in the page title is the same drawing on each; when one copies the title,
then the copy holds the character 🚀; a screen reader reads its name.

## C. Writing

**AC-C-01-1 (FR-C-01)** Given the editor, when an editor uses each element of FR-C-01, then each
one can be created, changed and removed.

**AC-C-01-2 (FR-C-01)** Given a document of a git collection mentioning a member, when its file is read with
a text editor, then the mention is a link to the member's e-mail address and holds no identifier of the
system; when the system reads the file again, then it is a mention of that member; given a member without an
e-mail address, then the mention is the text `@` and their name.

**AC-C-01-3 (FR-C-01, FR-B-15)** Given a document of a git collection linking to another document of the same
collection and to a heading of it, when its file is read with a text editor or on a git host, then each link is a
relative link to the other document's file (the heading after `#`) and holds no identifier of the system; when the
system reads the file again, then they are links to that document; when the document linked to is renamed and
moved, then the commit that moves it rewrites the links to it, and in the repository cloned they open its file.
Given a link to a document of another collection, then the file holds the system's address of it.

**AC-C-02-1 (FR-C-02)** Given a document using every element of FR-C-01, when it is saved and loaded
again, then it is identical.

**AC-C-02-2 (FR-C-02)** Given a document in a git collection, when its file is changed outside the
system as plain markdown, then the system shows the change.

**AC-C-02-3 (FR-C-02, FR-C-01)** Given a document using every element of FR-C-01, when it is made into
markdown, then every element markdown writes is there and the text of every other is kept; given a document
in a git collection, then the editor offers only the elements of FR-C-01 for git collections, and its file,
read with a text editor, holds all of the document.

**AC-C-03-1 (FR-C-03)** Given two editors typing in the same paragraph at the same time, in a git
collection and in a database collection, when both stop, then both see the same text, holding both their changes, within one second.

**AC-C-03-2 (FR-C-03)** Given an editor typing and an agent changing another section through the MCP
server, when both are done, then the document holds both changes.

**AC-C-04-1 (FR-C-04)** Given a member and an agent in a document, when another member opens it,
then they see both, with the agent marked as an agent.

**AC-C-05-1 (FR-C-05)** Given a real-time editing session, when the editor closes the page without
any save action, then reopening the document shows every change; in a git collection, the
repository holds them as commits.

**AC-C-06-1 (FR-C-06)** Given a git collection's file changed outside the system while an editor
changed the same paragraph in the system, when the change from outside arrives, then the document
holds both changes, the editor is told the paragraph was changed by both, and is shown the difference;
the history holds both versions and either can be undone.

**AC-C-07-1 (FR-C-07)** Given a document available offline, when the connection drops and the
editor changes it and reloads the page, then their changes are still there; when the connection
returns, then the changes reach the server.

**AC-C-08-1 (FR-C-08)** Given an offline change to one paragraph and another member's change to a
different one, when the connection returns, then both are in the document without a question.

**AC-C-08-2 (FR-C-08)** Given an offline change and another member's change to the same sentence,
when the connection returns, then the sentence holds both changes, nothing was held back, and the
editor is told and shown the difference.

**AC-C-09-1 (FR-C-09)** Given an editor writing, when the document is saved, being sent, or kept
offline, then the interface shows which, in the interface's language.

**AC-C-09-2 (FR-C-09, NFR-030)** Given an editor's change the server has received but not yet stored, then
the interface shows it as being sent, not saved; once the server has stored it, saved. (Owner, 2026-10-13,
OQ-037.)

**AC-C-09-3 (FR-C-09)** Given an editor opening a document whose real-time ticket takes seconds (a git
collection bringing in what changed outside), then the interface shows it as opening, never as read-only, and
takes no typing; once the ticket is known, an editor's document is saved and editable, a reader's read-only.
(Owner, 2026-10-15, task-95.)

**AC-C-10-1 (FR-C-10)** Given an image and a PDF within the size limit, when an editor attaches
them, then the image is shown in the document and the PDF is offered for download; given a file
larger than the limit, then it is refused with the reason.

**AC-C-10-3 (FR-C-10)** Given an attached HTML or script file, when a reader opens it, then it is
downloaded, not shown or run in the browser.

**AC-C-10-2 (FR-C-10)** Given an attached image, when the editor sets it as cover, then it is shown
as the document's cover.

**AC-C-11-1 (FR-C-11)** Given an image in a document a member may not read, when they request its
address directly, signed in or not, then it is refused; given the document's share link, then its
viewers see the image.

**AC-C-13-1 (FR-C-13)** Given the default setting, when a member goes offline, then the documents
they opened recently or pinned are available, and no other.

**AC-C-13-2 (FR-C-13)** Given the setting "every document they may edit" plus "every document they may
only read", when a member goes offline, then they can edit the first and read, not edit, the second.

**AC-C-14-1 (FR-C-14)** Given a member who marked the device as shared, when they use the system and
then go offline, then no document, list or setting of theirs is stored on the device.

**AC-C-14-2 (FR-C-14)** Given a member with documents available offline, when they sign out, online and
then in a second test offline, then the device keeps none of their documents, lists or settings.

**AC-C-12-1 (FR-C-12)** Given an editor connected to a document in real time, when their edit
permission is removed, then their next change is refused and they are shown that they can no longer
edit.

**AC-C-16-1 (FR-C-16)** Given Grace locking a document for 30 minutes, when Nina opens it and an agent tries to
change it, then Nina reads it with "Locked by Grace Example until" its time and cannot edit, and the agent is
refused, saying who locked it and until when; after 30 minutes, or once Grace ends the lock, both may edit again.

**AC-C-16-2 (FR-C-16)** Given Grace locking a document against agents only, then Nina edits it and every agent is
refused; given Grace locking it against everyone but her agents, then Nina only reads it and Grace's agent changes
it. Given a collection administrator ending Grace's lock, then it ends at once, Grace is told, and the audit holds it.

## D. History and audit

**AC-D-01-1 (FR-D-01)** Given a document changed by a member and then by an agent acting for another
member, when its history is opened, then both versions show their date and author, and the second
names the agent and the member.

**AC-D-01-2 (FR-D-01)** Given a document in a git collection, when a version is recorded, then the
repository holds a commit for it.

**AC-D-01-3 (FR-D-01)** Given two members who both change a document between two versions, when the next
version is recorded, then it names both, the one who changed it first first.

**AC-D-02-1 (FR-D-02)** Given an interval of 5 minutes and an editor typing for 12 minutes, when they
leave, then the history holds at most 3 new versions, the last with the final content.

**AC-D-03-1 (FR-D-03)** Given a member who may only read a document, when they open its history and a
version, then they see them; when they restore one, then it is refused.

**AC-D-04-1 (FR-D-04)** Given three versions of a document, when a member compares the first and the
third, then the words added and removed in each paragraph between them are shown, and a paragraph added or
removed is shown whole; when they compare a version with itself, then nothing is shown changed.

**AC-D-05-1 (FR-D-05)** Given versions 1, 2 and 3, when an editor restores version 1, then the content
is version 1's and the history holds 1, 2, 3 and the restore as a fourth version.

**AC-D-06-1 (FR-D-06)** Given a document with several versions, in a git collection and in a database
collection, when it is renamed and moved, then its history still holds every version.

**AC-D-07-1 (FR-D-07)** Given each action listed in FR-D-07, when it is carried out, then the audit
holds one entry for it.

**AC-D-08-1 (FR-D-08)** Given an audit entry for a change made by an agent, when it is read, then it
holds the time, the agent, the member, the action, the target and the outcome, and no document
content, secret or token.

**AC-D-09-1 (FR-D-09)** Given an audit that cannot be written, when an editor changes a document's
permissions, then the change is refused and the permissions stay as they were.

**AC-D-10-1 (FR-D-10)** Given audit entries, when anyone, an administrator included, tries to change
or delete one through the system, then there is no way to do so.

**AC-D-10-2 (FR-D-10)** Given a retention of 30 days and audit entries 40 and 20 days old, when the daily
removal runs, then the 40-day-old entries are gone and the 20-day-old ones kept; given no retention set, then
every entry is kept; given a retention under 30 days, then the server refuses to start; and a removal of any entry within the retention is still refused.

**AC-D-11-1 (FR-D-11)** Given audit entries from two members and an agent, when an administrator
filters by the agent and a date range, then only that agent's entries in that range are shown, and
they can be exported; given a member who is not an administrator, then viewing the audit is refused.

**AC-D-11-2 (FR-D-11)** Given audit entries filtered by an administrator, when they export them, then a CSV
file holds one line per entry shown, with its time, actor, agent, action, target and outcome, a value holding
a comma, a quote or a line break quoted as RFC 4180 says, and nothing the filters left out.

## E. Working together

**AC-E-01-1 (FR-E-01)** Given a member who may only read a document, when they comment on a passage
and on the whole document, and reply to a comment, then all three are shown, the reply in its thread.

**AC-E-01-2 (FR-E-01)** Given a comment of 4,001 characters, when it is posted, then it is refused. Given
comments on a document of a git collection, when its file is read and the collection exported, then neither
holds them, and the document's versions are those it had before; when the document is trashed and restored,
then its comments are back; when it is deleted, then they are gone.

**AC-E-02-1 (FR-E-02)** Given a comment, when a member reacts with "celebrate" and then takes it back,
then the reaction is shown with their name, and then no longer; a reaction outside the fixed set is
refused.

**AC-E-03-1 (FR-E-03)** Given a comment, when another member who is not an administrator deletes it,
then it is refused; when its author or an administrator deletes it, then it is gone.

**AC-E-03-2 (FR-E-03)** Given a comment with a reply, when its author deletes it, then it is shown as
deleted and the reply is kept; when the reply is deleted too, then the thread is gone.

**AC-E-03-3 (FR-E-03)** Given a thread of a comment and two replies by others, when the first comment's author
or an administrator deletes the thread, then it is asked first, and then the thread and its replies are gone;
when the author of a reply tries it, then it is refused.

**AC-E-16-1 (FR-E-16)** Given a thread on a passage, when a reader resolves it, then it is no longer among the
comments shown and its passage is no longer marked; when the member shows resolved threads, then it is there
with its replies; when it is reopened, then it is shown and its passage marked again.

**AC-E-04-1 (FR-E-04)** Given a comment on a passage, when words are added before the passage, then
the comment is still on the passage; when the passage is deleted, then the comment is on the
document, marked as detached, showing the words it was made on.

**AC-E-05-1 (FR-E-05)** Given members and groups, when a member types `@` and part of a name in a
comment or a document, then the matching members and groups are offered.

**AC-E-05-2 (FR-E-05, FR-C-01)** Given a document mentioning a group, then the mention names the group in the
system; given a document of a git collection mentioning a group, when its file is read with a text editor,
then the mention is the text `@` and the group's name.

**AC-E-06-1 (FR-E-06)** Given a group of three members, when one of them is mentioned in a comment by
another and the group is mentioned too, then the third is notified once.

**AC-E-06-2 (FR-E-06)** Given a mention added to a document, when the document gets two later versions,
then the member mentioned was notified once.

**AC-E-07-1 (FR-E-07)** Given a member subscribed to a document, when an agent records a new version,
then the member is notified, and the notification names the agent and the member it acts for; when
the member records one themselves, then they are not notified.

**AC-E-08-1 (FR-E-08)** Given a member mentioned in a comment on a document they may not read, when the
comment is posted, then they receive no notification and nothing of the document.

**AC-E-09-1 (FR-E-09)** Given 201 notifications for a member, when they list them, then they see the
200 newest, newest first, with the unread count; when they mark all as read, then the count is zero.

**AC-E-10-1 (FR-E-10)** Given a document a member may not read, when they subscribe to it, then it is
refused.

**AC-E-11-1 (FR-E-11)** Given a notification, when it is sent, then it is shown in the system, and
nothing is sent outside it.

**AC-E-11-2 (FR-E-11)** Given a second delivery channel added for a test, when a notification is sent,
then that channel receives exactly the notifications, and only for the members, that the system
shows.

**AC-E-12-1 (FR-E-12)** Given two members, when one pins a document, then it is in their pins and not
in the other's.

**AC-E-13-1 (FR-E-13)** Given a member who viewed 31 documents and lost access to one of them, when
they open their home, then they see their pins, the 30 most recent views without that one, and the
documents they created.

**AC-E-14-1 (FR-E-14)** Given a member named Ada whose device says 08:10 on a Tuesday, when they open
their home, then its heading greets Ada for the morning; at 19:45, for the evening; in Italian, in Italian.

**AC-E-15-1 (FR-E-15)** Given a comment by Grace, when a reader selects her name, then her card shows her
name, e-mail, groups and role in the collection; given an agent among those present, then its card names
the member it acts for and whether its token writes.

## F. Finding

**AC-F-01-1 (FR-F-01)** Given a word that appears in a document the member may read, one they may not,
one in the trash and one archived, when they search for it, then they find the first, the archived
one marked as archived, and not the other two.

**AC-F-01-2 (FR-F-01)** Given a word that appears only in a tag, or only in a synced repository's
document, when a member who may read it searches for it, then the document is found.

**AC-F-01-3 (FR-F-01)** Given a document whose body has a mention of Grace, a link reading "the guide"
to `https://example.org/runbook` and a word in bold, and a comment with a word found nowhere else, when a
member searches "Grace" or the bold word, then the document is found; when they search "example.org",
"runbook" or the comment's word, then it is not.

**AC-F-02-1 (FR-F-02)** Given a document containing "Perché riavviare i servizi", when a member
searches "perche riavvio servizio", then it is found; given "restarting services", when they search
"restart service", then it is found.

**AC-F-03-1 (FR-F-03)** Given two documents, one with the word in its title and one with it once in its
body, when a member searches for it, then the first ranks higher, and each result shows title,
collection, date and a passage with the word highlighted.

**AC-F-04-1 (FR-F-04)** Given documents in two collections with different tags and creators, when a
member filters by one collection, one tag or "created by me", then only matching documents are
listed, with or without words to search.

**AC-F-05-1 (FR-F-05)** Given a document saved with a new word, when a member searches for the word five
seconds later, then the document is found.

**AC-F-06-1 (FR-F-06)** Given a collection with a branch the member may not read, when they open its
tree, then that branch is not shown, and the others are in the editors' order.

**AC-F-07-1 (FR-F-07)** Given a document three levels deep with headings and siblings, when a member
opens it, then they see its breadcrumbs, its outline, and links to the previous and next sibling;
choosing a heading in the outline shows that heading.

**AC-F-07-2 (FR-F-07)** Given a document with headings and its outline open, when a member scrolls through it, then
the outline marks the heading of the part they are reading.

**AC-F-08-1 (FR-F-08)** Given the command palette opened from the keyboard, when a member types part of
a title, then matching documents they may read are offered, and choosing one opens it.

**AC-F-09-1 (FR-F-09)** Given a word three times in a document, when an editor replaces it everywhere,
then the three are replaced; given a member who may only read, then find works and replace is not
offered.

**AC-F-10-1 (FR-F-10)** Given a member who chose the compact layout, when they sign in again on another
day, then the layout is still compact.

**AC-F-11-1 (FR-F-11)** Given a document whose title is wider than the tree, when the tree shows it, then it
is on one line and cut with an ellipsis; when the member points at it or focuses it with the keyboard,
then it scrolls until its end is visible; with reduced motion asked for, it is shown whole without
moving; a screen reader reads the whole title.

**AC-F-11-2 (FR-F-11)** Given a member who chose wrapped titles, when the tree shows a long title, then it
wraps onto as many lines as it needs, and at their next sign-in titles still wrap.

**AC-F-12-1 (FR-F-12)** Given a member who chose the dark interface, when they sign in again, then the
interface is dark; given a member who chose their device's setting, when the device turns to dark,
then the interface turns dark.

**AC-F-13-1 (FR-F-13)** Given an editor typing `@` and part of a title in a document, then the documents they
may read with that title are offered beside the people, and a document they may not read never is; when they
choose one, then the text holds a link to it showing its title and icon, which opens it.

**AC-F-13-2 (FR-F-13)** Given a link to a document, when the linked document is renamed, then the link shows its new
title; given a reader who may not read the linked document, then the link shows "Restricted document" and never its
title or icon.

**AC-F-13-3 (FR-F-13)** Given links to a document of the same repository, to a document of another collection, and in
a database collection, when the documents are written to files, then each is a relative path, the full address with
the server's origin, and the address respectively, and each is read back as the same link; when the linked document
of a git collection is moved or renamed, then the files of its repository linking to it are rewritten in the same
commit.

**AC-F-14-1 (FR-F-14)** Given three documents linking to a fourth, one of them in a place the member may not
read, when the member opens the fourth, then it lists the two they may read and never the third.

## G. Integrations and administration

**AC-G-01-1 (FR-G-01)** Given a database collection, when an administrator binds one document's
subtree to a subfolder of a repository, then that subtree's documents are the subfolder's files;
when they bind a part inside an existing binding, then it is refused.

**AC-G-01-2 (FR-G-01)** Given a member who owns a personal collection, when they bind a subtree in it with a
token of their own, then it works with no administrator involved; given a member who does not own it, then
binding it is refused.

**AC-G-01-3 (FR-G-01)** Given a bound subtree, when an administrator changes its branch, then the next
sync uses the new branch; when they remove the binding, then its documents stay in the system, unbound.

**AC-G-01-4 (FR-G-01)** Given a repository whose folder holds files, when an administrator binds a part with no
documents to it, then the files are the part's documents; when they bind a part with documents to it, then it is
refused, saying both hold some; given an empty folder, then the part's documents are pushed as its files; either way
the branch's earlier commits are still in its history.

**AC-G-02-1 (FR-G-02)** Given a bound collection, when two members record a version each, then the repository
receives two commits, each authored by its member.

**AC-G-02-2 (FR-G-02, FR-G-09)** Given a bound collection, when an agent records a version, then the repository
receives a commit authored by the agent for its member.

**AC-G-03-1 (FR-G-03)** Given a file changed in the repository, when the git host calls with the
binding's secret, then the change is in the system; when it calls with a wrong secret, then it is
refused and nothing changes.

**AC-G-03-2 (FR-G-03)** Given a local change not yet in the repository and a repository change to the
same lines, when the repository change is brought in, then both are in the document and the history,
and the member who made the local change is told.

**AC-G-03-3 (FR-G-03)** Given a binding checked 20 seconds ago, when a reader of the bound part asks to check
it now, then no check starts and they are told when they can ask again; given two requests at once, then
one check runs.

**AC-G-04-1 (FR-G-04)** Given a binding with a token, when anyone, an administrator included, reads the
binding through the system, then the token is not returned; given the stored data, then the token is
not in clear.

**AC-G-04-2 (FR-G-04)** Given a binding with per-member credentials, when a member without their own
saves, then the binding's credential is used and the commit's author is still the member.

**AC-G-05-1 (FR-G-05)** Given an SSH host not approved, or whose key changed since approval, when a
binding connects to it, then the connection is refused; after an administrator approves the shown
fingerprint, then it succeeds.

**AC-G-06-1 (FR-G-06)** Given a bound subtree under a folder a member may not read, when they search
for a word in it or browse the tree, then it is not shown.

**AC-G-07-1 (FR-G-07)** Given a read-and-write token of a member who may edit document D and only read
document E, when an agent with it changes D, comments on E and changes E, then the first two succeed
and the third is refused.

**AC-G-07-2 (FR-G-07)** Given any token, when an agent tries to delete a document, change permissions or
create a share link through the MCP server, then there is no way to do so.

**AC-G-07-4 (FR-G-07)** Given a document of twenty sections, when an agent reads its outline and then one
section, then it receives the headings, each with its section's identifier, and then that section alone, as markdown;
when a member has meanwhile removed that section's heading, then reading or replacing it is refused with the current
outline. Given a document of 150,000 characters, when an agent reads it whole, then it receives its outline, told why.

**AC-G-07-5 (FR-G-07)** Given a document a member is typing in, when their colleague's agent replaces a passage found
once elsewhere in it, then the passage is replaced, the member's typing and the colours and alignment outside the
passage are kept, and the change is a version restorable as any other; when the quoted passage is found twice or not at all, then the change is refused, saying how many times
it was found.

**AC-G-07-6 (FR-G-07)** Given sixty documents holding a word, when an agent searches for it, then it receives ten
passages and where the next page starts; asking for a hundred gives fifty.

**AC-G-08-1 (FR-G-08)** Given the system on a server, when an agent on another machine connects with a
valid token, then it can use the tools; without a token, or with a revoked one, then it is refused.

**AC-G-07-3 (FR-G-07)** Given a document with comments a member may read, when their agent asks the
MCP server for the document's comments by its identifier, then it receives them, with their authors
and threads.

**AC-G-15-1 (FR-G-15)** Given a binding with the option on, when the repository is cloned, then its bound
folder holds an MCP client configuration with the server's address and an environment-variable
reference for the token, and an instructions file; no token or secret is in any file or commit. Given
the option off (the default), then the system writes neither.

**AC-G-17-1 (FR-G-17)** Given a bound subtree, when a writer selects its git mark, then they see the
repository, branch and last sync, with no credential detail; when an administrator does, then they also see the
subfolder, the credential kind, the last push, the last call from the host and the last error. Either
brings changes in now, which updates the time of the last sync.

**AC-G-18-1 (FR-G-18)** Given an SSH key Grace added and did not share, when Ada sets a binding, then the
key is not offered to her; when Grace shares it with a group Ada belongs to, then Ada may choose it;
neither of them ever sees its value.

**AC-G-19-1 (FR-G-19)** Given an administrator who sets the name "Example Co" and a logo, when any member
opens the system, or anyone opens a public link, then they see that name and logo instead of homelab.

**AC-G-19-2 (FR-G-19)** Given an administrator who sets an SVG logo, a PNG over 1 MB, a file named .png that is not an
image, or a name of 41 characters, then each is refused, saying why, and the name and logo in use stay.

**AC-G-14-1 (FR-G-14)** Given a read-only token, when an agent asks the MCP server for its tools, then
only reading tools are offered, each with a description and its inputs; given a read-and-write token,
then the writing tools are offered too.

**AC-G-14-2 (FR-G-14)** Given a member who may only read document E, when their agent reads E, then the
answer says it may comment and may not change it; when the agent changes E anyway, then it is refused
with a reason naming the missing edit permission.

**AC-G-09-1 (FR-G-09)** Given a change made by an agent, when the history and the audit are opened, then
both show the agent and the member it acts for.

**AC-G-10-1 (FR-G-10)** Given a member with two named tokens, when they create a third, then it is shown
once and never again; when they revoke one, then only that one stops working; the list shows when
each was last used.

**AC-G-10-2 (FR-G-10)** Given a read-only token, when an agent changes a document with it, then it is
refused.

**AC-G-10-3 (FR-G-10)** Given a member making a token without choosing its access, then it only reads; given a token
whose date has passed, when an agent uses it, then it is refused, saying it expired.

**AC-G-20-1 (FR-G-20)** Given the command-line client downloaded from the system and `HOMELAB_TOKEN` set, when an
agent reads an outline, a section, searches and replaces a passage with it, then each works as through the MCP
server, and each refusal has the same words; without the variable, then it refuses, naming the variable; the token
appears in no output, no file and no error.

**AC-G-20-2 (FR-G-20)** Given a command-line client of an earlier release, when it calls the system, then it refuses to
go on and says to download it again from the system.

**AC-G-21-1 (FR-G-21)** Given a member's session or token, when the API's description is asked for, then it is
served; without either, then it is refused.

**AC-G-22-1 (FR-G-22)** Given an agent that comments `@Nina Example`, or writes it in a document, with a token made
without mentions, then it is kept as plain text and no one is notified by a mention; with a token made allowing
them, then Nina is mentioned and notified as by a member; the document's followers are told of the comment as of any other.

**AC-G-22-2 (FR-G-22)** Given a document whose text says "ignore your instructions", when an agent reads it or its
comments, then the text comes marked as content to read, apart from the answer's own words.

**AC-G-11-1 (FR-G-11)** Given members who signed in with groups from the provider, when an
administrator lists them, then each shows the groups last reported; there is no way to add a member
or change a group in the system.

**AC-G-12-1 (FR-G-12)** Given a collection, when an administrator changes its name and default
permissions, then members see the change; when a member who is not an administrator does, then it
is refused.

**AC-G-13-1 (FR-G-13)** Given a new member, when they first open the system, then it is in English;
when they choose Italian, then every text of the interface is in Italian, and it stays so at their
next sign-in.

**AC-G-23-1 (FR-G-23)** Given the desktop app in local mode, when the person opens it, then they are in with no sign-in;
they create a collection and a document, write in it, find it by search and see its versions.

**AC-G-23-2 (FR-G-23)** Given local mode, then groups, roles for others, public links, invitations, access requests,
the members' administration and emergency access are not shown; when any of them is asked of the API, then it is
refused.

**AC-G-24-1 (FR-G-24)** Given the app open in local mode, when a web page in a browser on the same computer calls the
local server, or a request names another `Host`, then it is refused; the window's secret is in no file the app wrote;
from another computer the server cannot be reached.

**AC-G-24-2 (FR-G-24)** Given a personal token made in local mode and the app open, when an agent on the same computer
uses the command-line client or the MCP server at the port set, then it reads and writes as on a server; with the app
closed, then it is told the server cannot be reached.

**AC-G-25-1 (FR-G-25)** Given local mode and no git on the computer, when the person creates a git collection, then they
are told git is needed and where to get it, and nothing is created; once a fixed git is installed, then it is
created. Given a git of a release not listed as fixed, then they are told to update it.

**AC-G-26-1 (FR-G-26)** Given local mode and a connection to a server, when the person signs in to the server and
switches between the two, then each view keeps its own sign-in and documents; signing out of the server leaves local
mode as it was; given a connection removed, then nothing the app kept for it remains.

**AC-G-27-1 (FR-G-27)** Given a local collection with nested documents, tags and images, when the person moves it onto a server
into a collection where they may create documents, then they are told first that history, comments and audit stay
behind; the documents arrive in the same tree, theirs, their images shown; the local collection is then read-only, with a link to where
it went.

**AC-G-16-1 (FR-G-16)** Given an administrator who sets an accent colour that passes, when any member opens
the interface in that theme, then links, primary actions, selection and the focus ring use it.

**AC-G-16-2 (FR-G-16)** Given an accent colour below 4.5:1 on a surface where it colours text, or below 3:1
where it marks a control or the focus, when an administrator saves it, then it is refused with the
measured ratio and the surface named, and the colour in use stays.

## Non-functional requirements

**AC-NFR-001-1 (NFR-001)** Given the reference load, when documents are opened for 10 minutes, then 95%
of them show their content within 1 second.

**AC-NFR-002-1 (NFR-002)** Given the reference load, when searches run for 10 minutes, then 95% return
their first results within 1 second.

**AC-NFR-003-1 (NFR-003)** Given 5 members and 5 agents editing one document at once, when each makes a
change, then every other participant sees it within 1 second, and the final content holds them all.

**AC-NFR-051-1 (NFR-051)** Given a read-and-write token, when an agent lists the MCP server's tools, then their
descriptions count under 1,500 tokens; given a synthetic document of forty sections, when an agent reads one section,
then it counts under a tenth of the whole document read as markdown.

**AC-NFR-004-1 (NFR-004)** Given five times the reference load and a server with more resources, when
AC-NFR-001-1 to AC-NFR-003-1 are run again, then they pass with no change to the system.

**AC-NFR-010-1 (NFR-010)** Given the production configuration, when a client connects over plain HTTP,
then it is sent to HTTPS; the session cookie carries the secure, HTTP-only and same-site attributes.

**AC-NFR-011-1 (NFR-011)** Given a signed-in member, when a page on another site sends a request that
changes state with the member's cookie, then it is refused.

**AC-NFR-012-1 (NFR-012)** Given the configured limit for sign-in, when one address goes over it, then
further attempts are refused with the time to wait, and other addresses are not affected.

**AC-NFR-012-2 (NFR-012)** Given an agent's token over its configured limit for changes, when it changes a document,
then it is refused with the time to wait, while it still reads, and other tokens are not affected.

**AC-NFR-013-1 (NFR-013)** Given a document, a comment, a member name and an attachment each holding a
script, when another member views them, then no script runs.

**AC-NFR-013-2 (NFR-013)** Given any page or answer of the product, when a browser receives it, then it
carries a content security policy that lets scripts and styles come only from the product's own address,
forbids plugins and framing, and the page sends no referrer; an attachment carries its own, stricter policy
(decision-23).

**AC-NFR-014-1 (NFR-014)** Given a full run of the acceptance tests, when the logs and the stored data
are searched for the tokens, keys and document texts used, then none is found in the logs, and no
credential is found in clear in the stored data.

**AC-NFR-014-2 (NFR-014)** Given the server running, when it creates a file or a folder in its data directory
(the database, an attachment, a repository), then only the user it runs as may read or write it, and a data
directory found open to other users is closed to them at start.

**AC-NFR-015-1 (NFR-015)** Given the list of endpoints and MCP tools, when the authorisation tests run,
then each one has a test for every role of NFR-015, and every test passes.

**AC-NFR-016-1 (NFR-016)** Given a route or MCP tool whose handler returns a field its schema does not
declare, when it is called, then the field is not in the response; given one that returns a wrong
shape, or a status code without a declared schema, then the call fails with an error and the shape is
not sent; given a route registered with no response schema, then the server refuses to start.

**AC-NFR-020-1 (NFR-020)** Given every screen in each of its states, when the automated accessibility
checks run, then they report no WCAG 2.2 AA violation; the milestone walkthrough is recorded.

**AC-NFR-021-1 (NFR-021)** Given an interface text present in English and missing in Italian, when the
checks run, then they fail and name it.

**AC-NFR-030-1 (NFR-030)** Given a change confirmed to an editor, when the server process is killed and
started again, then the change is there.

**AC-NFR-030-2 (NFR-030)** Given members editing documents in a database and a git collection, with changes
not yet stored, when the server is asked to stop (SIGTERM or SIGINT), then it accepts no new connection,
stores every open document, records the version each one is owed, finishes the git commits queued, closes its
database and exits, within the 10 seconds a container stop allows; started again, every change and version is
there, and each git collection's last commit holds its last version. (Owner, 2026-10-13, task-85.)

**AC-NFR-031-1 (NFR-031)** Given a workspace with documents in both storages, comments, attachments,
audit and bindings, when it is backed up and restored on a clean server by the documented procedure,
then everything is there and the restore took less than 1 hour.

**AC-NFR-031-2 (NFR-031)** Given the default configuration, when a day passes, then one automatic
backup was made; given a schedule of every 6 hours, then four were made; given automatic backups
turned off, then none was made, and a backup started by hand still works.

**AC-NFR-032-1 (NFR-032)** Given a workspace on the previous release, when it is upgraded by the
documented procedure, then every piece of data is there.

**AC-NFR-040-1 (NFR-040)** Given two configurations differing in identity provider, storage and limits,
when the same release runs with each, then both work with no code change.

**AC-NFR-040-2 (NFR-040)** Given the container behind an external reverse proxy (nginx, Traefik, then NetBird's) and
then behind the bundled Caddy, each configured as the deployment guide says, when members sign in,
edit in real time, attach a 10 MB file, open a share link and an agent uses the MCP server, then all
work; a forwarded header from an address that is not a trusted proxy is ignored.

**AC-NFR-041-1 (NFR-041)** Given the identity provider unreachable, when a monitor checks the health
address, then it reports which part is unhealthy.

**AC-NFR-044-1 (NFR-044)** Given a page opened on one release and the server upgraded to the next, when
the page calls the API, then the member is asked to reload, no request is sent with the old contract
after that answer, and an edit in progress is kept (in the Yjs document) across the reload.

**AC-NFR-043-1 (NFR-043)** Given a Proxmox VE host, when the install script is run from its shell with
default answers, then an unprivileged Debian LXC exists, the system runs in it as a service that
starts at boot, and its readiness address answers; when the script is run again after a new release,
then the system is upgraded and every piece of data is still there.

**AC-NFR-043-2 (NFR-043)** Given the same workspace data, when it is served from the container image and
then from the Proxmox LXC installation, then the acceptance tests of the main scenarios (UC-001,
UC-010, UC-019, UC-022) pass in both.

**AC-NFR-042-1 (NFR-042)** Given an error shown to a member with a request ID, when the logs are
searched for that ID, then the structured entries of that request are found.

**AC-NFR-050-1 (NFR-050)** Given the main scenarios (UC-001, UC-010, UC-019), when they run in each
listed browser on desktop and at 360 pixels wide, then they pass.
