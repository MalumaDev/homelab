# Cross-cutting concerns

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

Concerns that every module meets, and where each is decided.

| Concern | Approach | Rests on |
|---|---|---|
| Permissions | The `access` module computes a member's effective read and edit rights from collection defaults and every ancestor, narrowing only; the same function serves HTTP, real time (per change), MCP, search (one SQL query), notifications and export. A list loads its items with their own grants in one query and narrows each from its parent's rights; what a member may not read answers 404, what they may read but not change 403 | FR-A-07 to FR-A-11, CON-005, decision-4 |
| Audit and history | One writer records the change and its audit entry in one transaction; no audit, no change; entries append-only by triggers; actors are members or agents with their member | FR-D-01, FR-D-07 to FR-D-10, CON-009, decision-3 |
| Merging | Yjs merges every change; overlaps with someone else's change are reported to the member who made it, with the difference and undo | FR-C-06, FR-C-08, decision-2 |
| Offline | Service worker for the app; y-indexeddb for the offline set chosen by the administrator; status always shown | FR-C-07 to FR-C-09, FR-C-13, decision-2, decision-6 |
| Agents | Tokens, scoped tools, writes through the live document, recorded as the agent's | FR-G-07 to FR-G-10, FR-G-14, decision-7 |
| Sign-in and session | OIDC with PKCE through openid-client; server-side sessions; local sign-out | FR-A-01 to FR-A-05, decision-5 |
| Request forgery and injection | Fetch Metadata with `Origin` fallback; content rendered safely; attachments other than images downloaded, never run | NFR-011, NFR-013, FR-C-10 |
| Secrets | Git credentials encrypted with the key in the data directory; tokens hashed; nothing secret in logs | NFR-014, FR-G-04 |
| Rate limits | Per address and per token, on sign-in, access requests, comments, uploads and MCP | NFR-012 |
| Languages | Lingui catalogues in Italian and English, English by default, strict compile in the checks; `Intl` for dates and numbers | FR-G-13, NFR-021, decision-6 |
| Accessibility | React Aria Components; automated checks and walkthroughs to WCAG 2.2 AA | NFR-020, decision-6 |
| Errors and logs | One error shape with the request ID; structured logs without personal content | NFR-042, `frontend.md` §3 |
| Search | FTS5 in the system database, Italian and English stems (Snowball's JavaScript), indexed when a document is stored | FR-F-01 to FR-F-05, decision-4, decision-27 |
| Notifications | Who is notified does not depend on the delivery channel; in-system now, e-mail or chat later | FR-E-11, CON-012 |
