# Vision

Status: Approved by the owner (G1), 2026-10-02. Task: task-17.

The statement of purpose: from now on it replaces
[original-intent.md](../discovery/original-intent.md) (AGENTS.md §1).

## Problem

[II] A team keeps its working knowledge (runbooks, decisions, checklists, how-tos) scattered, out
of date and hard to find. It needs one place, under its own control, where that knowledge is
written together, kept current, found quickly and shown only to the people who may see it
(`legacy:client/pages/LandingPage.tsx:34-39`; CON-002).

## Product

[NR] A self-hosted knowledge base for one team (CON-002, ASM-002): nested documents in
collections, written in a rich-text editor alone or together in real time, with version history,
comments, notifications and search. It does what `homelab-v2` does (CON-001), rebuilt to a sound
structure (KP-001 to KP-005); its content is demo content, and need not be moved over (CON-011).
It adds:

- separate read and edit permissions, inherited and only ever narrowed (CON-005);
- editing offline (CON-003);
- AI agents that read and edit documents through an MCP server, their edits shown as theirs
  (CON-003, CON-009);
- an interface in Italian and English (CON-007).

## Who it is for

The team's members, its administrators and the AI agents they use: see
[stakeholders.md](stakeholders.md).

## Principles

1. **The team owns its content.** Documents can live as plain files in a git repository the team
   controls, and can be exported (LD-006, LD-015).
2. **Nobody sees more than they may.** Every request, from a person or an agent, is checked
   against the document's permissions (CON-005).
3. **Nothing is lost.** Every change is in the history and can be restored; concurrent and
   offline edits are merged, overlaps are reported, nothing is silently dropped (LD-007, LD-008).
4. **Every change has an author.** People and agents are told apart in the history and the audit
   (CON-009).
5. **Sign-in belongs to the team's identity provider**, whichever standard OIDC provider it is, or,
   with no provider, to accounts the system keeps (CON-006).
6. **Sized to grow.** 20 people and 5 at once today, agents included, with no design choice that
   caps growth (CON-008).

## Success

[NR] To be made measurable at G2:

- the scenarios in [scope.md](scope.md) work for people and agents at today's size (CON-008);
- the structural problems KP-001 to KP-004 do not recur.
