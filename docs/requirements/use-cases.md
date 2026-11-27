# Use cases

Status: Approved by the owner (G2), 2026-10-03. Area A: task-20, task-21. Area B: task-22. Area C: task-23. Area D: task-24. Area E: task-25. Area F: task-26. Area G: task-27.

[NR] How the requirements in [functional-requirements.md](functional-requirements.md) are used
together. Roles: [stakeholders.md](stakeholders.md).

## UC-001 Sign in and out

Actor: member.

1. The member opens a page of the system without a session.
2. The system sends them to the team's OIDC provider, or asks for their local account's username
   and password, or offers both, as configured (FR-A-01, FR-A-02).
3. They sign in; the system takes their identity and groups (FR-A-03) and returns them to the page
   they opened (FR-A-04).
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

## UC-009 Read a collection outside the system

Actor: operator.

1. The operator clones a git collection's repository on another machine (FR-B-02).
2. They read its documents, their tree, metadata and history with git and a text editor, without
   the system or a database (FR-B-01, FR-B-02).

## UC-010 Write a document together

Actors: two editors and an agent.

1. Two editors open the same document; each sees the other in it (FR-C-04).
2. They write at the same time, with headings, a table and a task list (FR-C-01, FR-C-03); an
   agent adds a section through the MCP server, shown as the agent's (FR-C-03, FR-C-04).
3. Nothing needs saving; the content is kept without loss and is in the history (FR-C-02, FR-C-05).
4. An administrator removes one editor's edit permission; that editor can no longer change it
   (FR-C-12).

## UC-011 Review overlapping changes

Actor: editor.

1. An editor's offline change, or a change made to a git collection's file outside the system,
   touched a paragraph someone else changed in the meantime; both are merged (FR-C-06).
2. The editor is told, sees the difference with the previous version, and undoes one change from the
   history (FR-D-04, FR-D-05).

## UC-012 Edit offline

Actor: editor.

1. The connection drops while an editor writes in a document available offline; the interface says
   the changes are kept offline (FR-C-07, FR-C-09, FR-C-13).
2. They go on editing. When the connection returns, their changes are sent and merged; they are told
   of a paragraph someone else also changed (FR-C-08).

## UC-013 Illustrate a document

Actor: editor; a reader.

1. The editor adds images and a PDF to a document and picks an image as its cover (FR-C-10).
2. A reader of the document sees them; a member who may not read it cannot open them, even with
   their address (FR-C-11).

## UC-014 Find and undo a change

Actor: editor.

1. An editor sees that a section of a document is wrong. They open its history: each version shows
   its date and author, a member or an agent for a member (FR-D-01, FR-D-02).
2. They compare two versions and find the change (FR-D-04).
3. They restore the version before it; the restore is a new version, and the history keeps the
   change (FR-D-05).

## UC-015 Review what an agent did

Actor: administrator.

1. The administrator filters the audit by one agent over the last week (FR-D-11).
2. Each entry shows the action, the document, the member the agent acts for and the outcome
   (FR-D-07, FR-D-08).
3. They export the result (FR-D-11).

## UC-016 Discuss a passage

Actors: a reader, an editor, a group.

1. A reader selects a passage and comments on it, mentioning the editor and a group (FR-E-01,
   FR-E-05).
2. The editor and the group's members who may read the document are notified; members who may not
   are not (FR-E-06, FR-E-08).
3. The editor replies; the reader is notified of the reply, and reacts to it (FR-E-02, FR-E-07).
4. The editor rewrites the passage; the thread stays on it (FR-E-04).

## UC-017 Follow a document

Actor: member.

1. A member subscribes to a document (FR-E-10).
2. When someone else, or an agent, records a new version, they are notified (FR-E-07).
3. They read their notifications and mark them as read (FR-E-09).

## UC-018 Start the day

Actor: member.

1. A member opens the system on their home: pinned documents, recently viewed, created by them
   (FR-E-12, FR-E-13).
2. They pin a document they will need all week (FR-E-12).

## UC-019 Find an answer

Actor: member.

1. A member searches "riavvio servizio" (restarting the service) (FR-F-01).
2. The results include a document that says "riavviare i servizi", ranked by relevance with the words
   highlighted (FR-F-02, FR-F-03).
3. Too many results: they narrow to the "Runbooks" collection and the tag "prod" (FR-F-04).
4. They open the document, jump to the heading they need from the outline, and go on to the next
   document of the runbook (FR-F-07).

## UC-020 Move around quickly

Actor: member.

1. A member opens the command palette from the keyboard, types part of a title and opens the
   document (FR-F-08).
2. They find a word in it; being an editor, they replace it everywhere in the document (FR-F-09).

## UC-021 Keep a collection in a team repository

Actors: administrator; editor; git host.

1. The administrator binds the collection to a branch of the team's repository over SSH; they
   review and approve the host's fingerprint (FR-G-01, FR-G-04, FR-G-05).
2. Every version an editor records is pushed, with the editor as author (FR-G-02).
3. A colleague changes a file in the repository; the git host calls the system, which brings the
   change in, merged with what was typed meanwhile; where both changed the same paragraph, the editor who
   typed there is told and shown the difference (FR-G-03, FR-C-06; decision-2: changes always merge).

## UC-022 Let an agent work on documents

Actors: member; agent.

1. A member creates a read-and-write MCP token named after their agent (FR-G-10).
2. The agent connects over the network with it and is told which tools it has (FR-G-08, FR-G-14).
3. It searches, reads a document's outline and one section, learns it may change it, and replaces a passage
   (FR-G-07, FR-G-14).
4. The change is shown as the agent's, for that member, in the document's history and the audit
   (FR-G-09).
5. The member revokes the token; the agent can no longer connect (FR-G-10).

## UC-024 Comment from a repository

Actors: member; their agent, working in a clone of a bound repository.

1. The administrator turned on the MCP configuration for the binding (FR-G-15).
2. The member's agent, opened in the clone, finds the configuration and the instructions, and
   connects with the token in the member's environment (FR-G-08, FR-G-15).
3. It reads the comments of the document it is editing, by the identifier in the file, and adds
   one; the comment is the agent's, for the member, and is audited (FR-G-07, FR-G-09).

## UC-025 Use homelab alone, then bring it to the team

Actor: a person with the desktop app.

1. They install the app and, with no server, write documents in a collection of their own (FR-G-23).
2. Their agent, on the same computer, reads and changes them with a personal token while the app is open (FR-G-24).
3. They make a git collection; the app asks them to install git first (FR-G-25).
4. They add a connection to their team's server, sign in, and switch between the two (FR-G-26).
5. They move their collection onto the server; the local one becomes read-only, with a link to it (FR-G-27).

## UC-023 Administer the workspace

Actor: administrator.

1. The administrator lists the members and their groups, as the provider reported them (FR-G-11).
2. They change a collection's default permissions (FR-G-12).
3. They switch their interface to Italian (FR-G-13).
