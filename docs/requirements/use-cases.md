# Use cases

Status: Draft (G2), 2026-10-02. Area A: task-20, task-21. Area B: task-22.

[NR] How the requirements in [functional-requirements.md](functional-requirements.md) are used
together. Roles: [stakeholders.md](stakeholders.md).

## UC-001 Sign in and out

Actor: member.

1. The member opens a page of the system without a session.
2. The system sends them to the team's OIDC provider (FR-A-01, FR-A-02).
3. They sign in there; the system takes their identity and groups (FR-A-03) and returns them to
   the page they opened (FR-A-04).
4. Later they sign out (FR-A-05), or the session ends after its configured time (FR-A-04).

## UC-002 Give a group read-only access to a document

Actor: editor of the document.

1. The editor opens the document's permissions. They see what it inherits from its parent and its
   collection (FR-A-07, FR-A-08).
2. They let one group edit, and another group only read (FR-A-12).
3. The system refuses any setting that would give more than the parent gives (FR-A-09).
4. Members of the second group can read and comment on the document, and see no editing controls
   (FR-A-10, FR-A-13); members of neither group do not see it anywhere (FR-A-11).

## UC-003 Ask for access

Actor: member without access.

1. A member follows a link to a document they may not read; the system tells them so without
   showing anything of it (FR-A-11).
2. They ask for access, with a note (FR-A-14).
3. Every administrator is notified; one changes the document's permissions (FR-A-06, FR-A-12).

## UC-004 Share a document outside the team

Actor: editor of the document; an external viewer.

1. The editor creates the document's share link and sends it (FR-A-15).
2. The external viewer opens it without signing in and reads that document only (FR-A-16).
3. The editor sees how many times it was viewed (FR-A-18), and later revokes it; the link stops
   working (FR-A-17).

## UC-005 Set up a collection

Actor: administrator.

1. The administrator creates a collection, choosing its storage and its default permissions
   (FR-B-01, FR-A-07).
2. They add templates for the documents the team writes most (FR-B-11, FR-B-12).

## UC-006 Organise documents

Actor: editor.

1. The editor creates a document from a template under an existing one (FR-B-03, FR-B-04,
   FR-B-11).
2. They tag it, rename it and move it, with its children, to another folder; links to it keep
   working (FR-B-05, FR-B-10, FR-B-15).
3. They put the folder's documents in the order the team reads them (FR-B-06).

## UC-007 Retire a document

Actor: editor.

1. The editor archives a document that is no longer current, or moves an obsolete one to the
   trash, with its children (FR-B-07, FR-B-09).
2. A member who needs it again finds it in the archive, and an editor restores it (FR-B-07).
3. The editor deletes a document from the trash for good (FR-B-08).

## UC-008 Back up and restore a collection

Actor: member.

1. The member exports a collection (FR-B-13).
2. Later they import the archive into a collection; the files that cannot be imported are listed
   (FR-B-14).

## UC-009 Run without a database

Actor: operator.

1. The operator installs the system with git collections only and no database (FR-B-02).
2. Members use it as usual (FR-B-01).
