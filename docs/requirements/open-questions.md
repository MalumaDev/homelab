# Open questions

Status: Canonical since G2, 2026-10-02 (AGENTS.md §10). Task: task-18.

Questions OQ-001 to OQ-012, all resolved, are in the frozen
[G0–G1 record](../discovery/open-questions.md). IDs are never reused.

| ID | Question | Raised by | Status |
|---|---|---|---|
| OQ-013 | Who may change a document's permissions: every member who may edit it (as in the legacy project, where edit and permissions are one gate), or only administrators? Proposed: editors, within FR-A-09. | FR-A-12 | Resolved 2026-10-02 (owner): editors, within FR-A-09; administrators always. |
| OQ-014 | Who may create a document's public share link: every member who may edit it, or also those who may only read it? Proposed: editors only, since the link exposes the document outside the team. | FR-A-15 | Resolved 2026-10-02 (owner): editors only. |
| OQ-015 | When a folder is archived, trashed or deleted, what happens to its children? In the legacy project they stay in the tree, moved up a level (`legacy:server/content/store.ts:3-16`). Proposed: they go with it, and come back with it (FR-B-09). | FR-B-09 | Resolved 2026-10-02 (owner): yes, as proposed. |
| OQ-016 | Who manages a collection's templates? In the legacy project any member creates or deletes any template (`legacy:server/routes/api.ts:729-750`). Proposed: the collection's editors and administrators (FR-B-12). | FR-B-12 | Resolved 2026-10-02 (owner): yes, as proposed. |
| OQ-017 | Must a link to a document keep working after it is renamed or moved? In the legacy project a document's address is its path, so the link breaks. Proposed: yes (FR-B-15). | FR-B-15 | Resolved 2026-10-02 (owner): yes. |
| OQ-018 | Are files other than images attached to documents (PDFs, spreadsheets, archives)? The legacy project accepts only PNG, JPEG, WebP and GIF up to 2 MB (`legacy:server/routes/api.ts:443-457`). Proposed: images only for now, the size limit configurable (FR-C-10). | FR-C-10 | Resolved 2026-10-03 (owner): images and other files, up to 10 MB. |
| OQ-019 | Is real-time editing available in every collection? In the legacy project only database collections edit in real time; git collections need an explicit save, with the conflict merge of FR-C-06 (LD-007). Proposed: real time everywhere, git collections recording versions as commits; the explicit save and its merge then serve offline changes and changes made to the files outside the system. | FR-C-03, FR-C-06 | Resolved 2026-10-03 (owner): yes, real time everywhere. |
| OQ-020 | Which documents are available offline? Proposed: those the member opened recently and those they pinned (E4), not every document they may read. | FR-C-07 | Resolved 2026-10-03 (owner): configurable, as any combination of recent, pinned, editable and read-only documents (FR-C-13). |
| OQ-021 | What happens when the audit cannot be written? In the legacy project the failure is ignored and the action goes on (`legacy:server/audit.ts:11-13`). Proposed: an action that changes content or permissions is refused (FR-D-09); sign-in and reading go on. | FR-D-09 | Resolved 2026-10-03 (owner): yes, as proposed. |
| OQ-022 | How long is the audit kept? The legacy project keeps it forever, in one growing file, and never reads it (LD-013). Proposed: forever by default, configurable (FR-D-10). | FR-D-10 | Resolved 2026-10-03 (owner): yes, as proposed. |
| OQ-023 | Does a mention written in a document notify, as one in a comment does? In the legacy project only comment mentions notify (`legacy:server/routes/api.ts:369`). Proposed: yes, once, when the mention is added (FR-E-06). | FR-E-06 | Resolved 2026-10-03 (owner): yes, as proposed. |
| OQ-024 | Are notifications also sent outside the system (e-mail, chat)? The legacy project shows them only in the system (LD-010). Proposed: in the system only, for now (FR-E-11). | FR-E-11 | Resolved 2026-10-03 (owner): in the system only, with e-mail or chat addable later. CON-012. |
| OQ-025 | Must search understand Italian word forms? The legacy search stems English words only (`legacy:server/search.ts:127`, `porter`), so an Italian plural or verb form is missed. Proposed: it ignores case and accents and finds word forms in Italian and English text (FR-F-02). | FR-F-02 | Open |
