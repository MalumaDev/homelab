# Known legacy problems

Status: Draft (G0), 2026-10-02. Task: task-5; KP-006: task-23; KP-007: task-25.

Problems of `homelab-v2` the new system must not repeat. The owner's reason for the
reimplementation is that the legacy project "was not well structured" (OQ-004, 2026-10-02); the
entries below are the structural problems the code shows. IDs follow AGENTS.md §10.

| ID | Problem | Tag | Evidence |
|---|---|---|---|
| KP-001 | All HTTP endpoints, about 60, sit in one 1026-line file: auth checks, validation, ACL and storage calls for every feature share one module. | [LF] | `legacy:server/routes/api.ts:62-995` |
| KP-002 | Screens are large single components: the document view is 880 lines, settings 535, the app shell 516. | [LF] | `legacy:client/pages/DocView.tsx`, `legacy:client/pages/SettingsPage.tsx`, `legacy:client/components/AppShell.tsx` |
| KP-003 | Tests cover the storage and ACL core only: 10 test files for 88 source files, none for the HTTP API, comments, search, share links, notifications, real-time editing or the Postgres store. The plan required real-Postgres tests (`legacy:BUILD_PLAN.md`, phase 4); none exist. | [LF] | `legacy:tests/` |
| KP-004 | Features were added outside the plan, and the plan was not updated: the docs no longer describe the system. | [LF] | [original-intent.md](original-intent.md) §5 |
| KP-005 | The history is hard to read: 16 of 47 commits carry no message ("(N files changed)"), are reverts or interrupted saves, or re-untrack `node_modules` and `data/` that had been committed. | [LF] | legacy commits `0932eb56`, `0082aa72`, `b46d734b`, `9047a2c3`, `91cf3c4e`, `af18510a`, `7bbe4a1e`, `dad24343`, `bc31a6d3` and others |
| KP-006 | Uploaded images are served to anyone who has their address, with no sign-in and no permission check: an image in a restricted document is readable outside it. Found at G2 (task-23). | [LF] | `legacy:server/index.ts:43`, `legacy:server/routes/api.ts:443-457` |

[II] KP-001 to KP-004 together explain "not well structured": features were added fast, on top
of one router and a few large components, without tests or plan updates to hold them in place.
| KP-007 | Comment and mention notifications are sent without checking that the recipient may read the document: a member mentioned, or a group member, without access receives the document's title and the comment's text. Found at G2 (task-25). | [LF] | `legacy:server/routes/api.ts:368-390` |
