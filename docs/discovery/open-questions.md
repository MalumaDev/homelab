# Open questions (G0–G1)

The canonical list until G2 (AGENTS.md §10). IDs are never reused.

| ID | Question | Raised by | Status |
|---|---|---|---|
| OQ-001 | `AGENTS.md` §1 describes a mammography review and annotation tool, and §3 and §9 assume medical data. The legacy project at `../homelab-v2` is a team knowledge base with no medical content. Which is right: is the legacy location wrong, or is `AGENTS.md` describing another project? | [original-intent.md](original-intent.md) §1 | Resolved 2026-10-02 (owner): a leftover from an old project; `homelab-v2` is the source of truth. `AGENTS.md` §1, §3, §7.1, §9, §11.1, §12.1 and §13 corrected. |
| OQ-002 | Who is it for: one person's homelab, a team, or both? The name and the gethomepage.dev wiring suggest a homelab; the landing page says "Team knowledge base". | [original-intent.md](original-intent.md) §4 | Resolved 2026-10-02 (owner): for a team. |
| OQ-003 | Does the legacy "permanently out of scope" list (marketplace, kanban boards, native mobile and offline, AI features beyond a read-only MCP server) carry over to the new system? | [original-intent.md](original-intent.md) §4 | Resolved 2026-10-02 (owner): offline editing and an MCP server with read and write access are in; the marketplace, generic boards, native mobile apps and other AI features stay out for now. |
| OQ-004 | Why is the legacy project being reimplemented rather than continued? Which of its problems must the new system avoid? | [original-intent.md](original-intent.md) §6 | Resolved 2026-10-02 (owner): the legacy project was not well structured; the problems are KP-001 to KP-005 in [known-problems.md](known-problems.md). |
| OQ-005 | Does the team need people who can read but not edit? In the legacy project anyone who can see a page can also change and delete it. | [legacy-decisions.md](legacy-decisions.md), notes | Resolved 2026-10-02 (owner): yes. Some users can read but not edit some documents, depending on how permissions are set; permissions are inherited by default. CON-005. |
| OQ-006 | Permissions are inherited "by default": can a document give someone more access than its parent gives (for example edit, where the parent gives read), or can it only narrow, as in the legacy project? | CON-005; LD-005 | Resolved 2026-10-02 (owner): it can only narrow, as in the legacy project. CON-005. |
| OQ-007 | How far may the team grow (users, documents, people editing at the same time), so that the system is sized for it? | [assumptions.md](assumptions.md), ASM-003 | Open |
| OQ-008 | Which interface languages are needed first, and which is the default? Is document content also translated, or only the interface? | [constraints.md](constraints.md), CON-007 | Open |
