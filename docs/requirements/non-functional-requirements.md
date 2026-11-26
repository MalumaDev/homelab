# Non-functional requirements

Status: Approved by the owner (G2), 2026-10-03. Task: task-28.

[NR] How well the system does what [functional-requirements.md](functional-requirements.md) says.
Each one is measurable and has an acceptance criterion in
[acceptance-criteria.md](acceptance-criteria.md). The numbers were confirmed by the owner on
2026-10-03 (OQ-028).

**Reference load** (CON-008): 20 members, 5 of them active at once, plus 5 agents working through the
MCP server, on 10,000 documents, on one server of the size the operator documents.

## Performance and growth

| ID | Requirement | Source |
|---|---|---|
| NFR-001 | At the reference load, opening a document shows its content within 1 second for 95% of requests. | CON-008 |
| NFR-002 | At the reference load, a search returns its first results within 1 second for 95% of searches. | CON-008, LD-011 |
| NFR-003 | One document is edited in real time by 5 members and 5 agents at once with every change shown to the others within 1 second (FR-C-03). | CON-008 |
| NFR-051 | Agents spend few tokens: the MCP server's tools, for a read-and-write token, are described in under 1,500 tokens; reading one section of a long document costs under a tenth of reading it whole. Tokens are counted as characters divided by four, on fixed synthetic documents. | owner, 2026-11-26 (S8 plan, task-107) |
| NFR-004 | Growth needs no redesign: at five times the reference load, the targets of NFR-001 to NFR-003 are met by giving the server more resources, with no change to the system. | CON-008 |

## Security

| ID | Requirement | Source |
|---|---|---|
| NFR-010 | In production every connection uses HTTPS, and the session cookie is secure, HTTP-only and same-site. | LD-003, `legacy:server/session.ts:24-27` |
| NFR-011 | Every request that changes state is protected against cross-site request forgery. | `legacy:BUILD_PLAN.md`, "Ongoing — security" |
| NFR-012 | Sign-in, access requests, comments, uploads, share links opened without a session and the MCP server are rate limited per member and per address; going over the limit is refused with the time to wait. An agent's requests, through the MCP server or the command-line client, are also limited per token, its changes more strictly than its reads. | LD-014; share links, S2b plan step 5 (owner, 2026-10-08); per token, owner, 2026-11-26 (S8 plan, task-107) |
| NFR-013 | Content written by members and agents cannot run code in another member's browser: anything rendered from markdown, comments, names or attachments is made safe first. | FR-C-10, KP-006 |
| NFR-014 | Secrets (git credentials, keys) are encrypted at rest; MCP tokens and share tokens are random with at least 160 bits; no secret, token or document content is written to the logs, but the one-time setup code FR-A-23 writes there on purpose. | LD-012, LD-015, LD-016, AGENTS.md §9; the setup code in the log, owner 2026-11-25 (FR-A-23, task-116) |
| NFR-015 | Every endpoint and MCP tool is covered by an authorisation test for each role: no session, reader, editor, administrator, agent with a read-only token, agent with a read-and-write token. | FR-A-11, AGENTS.md §12.1 |
| NFR-016 | No field leaves the server unless the API contract declares it: every response of every endpoint and MCP tool is checked against its declared schema before it is sent, and one that does not match is an error, never sent. | owner, 2026-10-05 (decision-15) |
| NFR-017 | An imported archive is read from a temporary file, never whole in memory, and refused whole before anything is written when it is larger than the import size an administrator sets (500 MB by default), or when it could harm the server: a name leaving the collection or equal to another, a symbolic link, an encrypted entry, more than 10,000 files, a file over 20 MB, a file expanding more than 100 times, or entries overlapping each other. The member is told why. | owner, 2026-10-08 (decision-19) |

## Accessibility and languages

| ID | Requirement | Source |
|---|---|---|
| NFR-020 | The interface meets WCAG 2.2 AA, verified by automated checks and by a keyboard and screen-reader walkthrough at each milestone. | `docs/engineering/frontend.md` §1 |
| NFR-021 | No interface text is missing in either language: a check fails if Italian and English do not hold the same texts. | CON-007, FR-G-13 |

## Data safety

| ID | Requirement | Source |
|---|---|---|
| NFR-030 | A change the system has confirmed to the member survives a crash or a restart of the server. | LD-007, vision.md principle 3 |
| NFR-031 | All data (documents, history, comments, attachments, audit, settings, credentials) can be backed up by a documented procedure and restored on a clean server within 1 hour. Automatic backups run on a configured schedule (every day by default), and can be turned off where the operator backs up otherwise. | stakeholders.md, operator, owner (OQ-028) |
| NFR-032 | Upgrading to a new release keeps every piece of data, with no manual step beyond the documented one. | stakeholders.md, operator |

## Operation

| ID | Requirement | Source |
|---|---|---|
| NFR-040 | Everything an operator sets (identity provider, storage, limits, the offline set, intervals, the backup schedule, the public URL and the reverse proxy in front) is configuration: no code change. | CON-006, ASM-002 |
| NFR-041 | The system reports whether it is healthy (able to serve, reach its storage and its identity provider) at an address a monitor can check. | stakeholders.md, operator |
| NFR-044 | A client older than the server (a page left open across an upgrade) never calls the API with a stale contract: every API response carries the release version, and a client that sees a newer one asks the member to reload, keeping what they were writing. | owner, 2026-10-05 (decision-15) |
| NFR-043 | The system can be installed in two supported ways: the container image, or on a Debian container (LXC) on Proxmox VE with an install script run from the Proxmox host; the same script upgrades it. Both keep the data in one directory and give the same features. | owner, 2026-10-03 (decision-8) |
| NFR-042 | Logs are structured, carry the request ID shown to members on errors, and hold no personal content (NFR-014). | `docs/engineering/frontend.md` §3 |

## Compatibility

| ID | Requirement | Source |
|---|---|---|
| NFR-050 | The client works in the last two versions of Chrome, Edge, Firefox and Safari, on desktop and on mobile browsers from 360 pixels wide. | CON-004, `docs/engineering/frontend.md` §7 |
