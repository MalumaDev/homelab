# Acceptance criteria

Status: Draft (G2), 2026-10-02. Area A: task-20, task-21.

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
