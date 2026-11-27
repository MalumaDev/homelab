# S8: agents

Status: **Done 2026-11-27** (approved by the owner 2026-11-26 with its six proposals). Task: task-107 (subtasks
task-107.1 to task-107.11). Open from it, as tasks: task-120 (AC-G-22-2, a document's and its comments' text marked as
content to read, assigned to no step). The desktop app, after S8, is task-119.

An AI agent works in homelab for a member: it lists collections, searches, reads documents and their comments, and,
with a read-and-write token, creates documents, changes them and comments, always within its member's permissions and
recorded as the agent with its member (FR-G-07 to FR-G-10, FR-G-14, FR-G-15, AC-G-02-2, NFR-012). Every step that
changes how the interface looks updates its stories and republishes the review catalogue (`frontend.md`).

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What the owner decided

| When | Question | Owner's choice |
|---|---|---|
| 2026-11-06 | How agents reach homelab | **Agents that spend few tokens**: a frugal MCP server and a command-line client with a skill; not an agent's code run on the server (code mode), for the sandbox it needs (task-107) |
| 2026-11-26 | Is there a better way, after a new search | **The two kept, on one shared core, and the OpenAPI document published** (option A + B): the agent's operations are endpoints of the HTTP API; the MCP server and the command-line client are thin adapters over them |
| 2026-11-26 | Agents' mentions, and keeping others out of a document | **Mentions allowed per token**, off by default (FR-G-22); **a lock on a document** by an editor, up to 2 hours, everyone else kept out by default or, as they choose, only agents or everyone but their own agents; collection administrators may end it (FR-C-16), step 7b |
| 2026-11-26 | Which agents first, after a deeper search | **Coding agents with a shell, such as Claude Code, for now**: they take the MCP server with the personal token as a header, and the command line. Chat applications (claude.ai, ChatGPT) and a desktop app later, on the same core (below) |

The search of 2026-11-26 (sources in task-107's notes) found: a purpose-built command-line client beats an agent
calling the API with `curl` (94% against 84% of tasks done with Claude Code, 1.3 to 1.8 times fewer tokens) and keeps
the token out of the agent's context; MCP stays the only way for agents in chat applications, which have no shell;
MCP's revision 2026-07-28 is stateless, so the MCP server is one more HTTP route; UTCP, A2A, gateways and WebMCP do not
replace either (WebMCP, tools declared by a web page, is a Chrome origin trial, to look at again once it ships).

The deeper search of 2026-11-26 (task-107's notes) confirmed the shape (Outline, Notion, Slack and Atlassian offer a
remote MCP server, a token for headless use, and a command line or skill beside it) and found what the scope above
leaves for later, each a task of its own when S8 closes:

- **Chat applications need OAuth**: ChatGPT takes nothing else, claude.ai's request headers are a beta for few
  organisations, and both reach the server from their cloud, so an installation not on the public internet stays out.
  homelab as its own OAuth 2.1 authorisation server (authorisation code with PKCE, client identity by CIMD), signing in
  as today and issuing the same kind of token, needs a decision and its requirements.
- **Claude Desktop without OAuth**: the command-line file also run as a local MCP server (stdio) and packed as an
  `.mcpb` bundle.
- **A desktop app**: agents call its operations, never drive its screens; it offers the same core as a local MCP
  server. Driving the screens (computer use) stays a fallback, which the accessible interface keeps workable.

So that none of this redoes S8, the core is a module of plain functions (an actor, its inputs, the store) with Zod
schemas, which the HTTP routes, the MCP server and later the desktop app all call; the MCP tools' schemas come from the
same Zod schemas as the OpenAPI document.

## What the owner decides before the plan

| Question | Proposal | What it changes |
|---|---|---|
| What an agent reads and writes, so that it spends few tokens | **Markdown, an outline, one section, one passage**: a document read as markdown, or as its outline (headings with their section identifiers) and then one section; a change as a passage replaced by another (the old text quoted, refused when it is not found exactly once), or a section replaced, merged into the live document as the agent; search answering passages, ten by default and at most fifty, a page at a time. The same operations for MCP and the command line | FR-G-07 and new criteria (step 1); the endpoints (step 4) |
| How many tokens, measured how | **A budget, an NFR**: the MCP tool list under 1,500 tokens for a read-and-write token; reading one section of a long document under a tenth of reading it whole; measured in characters divided by four, the approximation every model vendor gives, on fixed synthetic documents, checked by a test so that it never grows unseen | A new NFR (step 1); its test (step 8) |
| How the command-line client reaches the agent's machine | **Served by homelab itself**: one JavaScript file with no dependencies, for Node 22 or later, downloaded from the server (`/agents/homelab.mjs`), always of the server's release (as the client is, NFR-044); its skill file beside it (`/agents/SKILL.md`), naming the server's address. Nothing published to npm | A decision (step 2), FR (step 1) |
| Where the token lives for the command-line client | **An environment variable** (`HOMELAB_TOKEN`), never an argument, never written to a file by the client, never printed: the agent's context never holds it | FR (step 1) |
| The OpenAPI document | **Served to whoever has a session or a token** (`GET /api/openapi.json`), never anonymously: an agent with neither the command line nor MCP can still learn the API | FR (step 1); one route (step 4) |
| What a token may do, against an agent misled by what it reads (prompt injection) | **Read-only by default**, read and write only when chosen; an optional expiry; a rate per token for reads and a smaller one for writes (NFR-012); an agent's comment never mentions, so it notifies no one but the document's followers; a document's text in an answer marked as content to read, not instructions | FR-G-10, NFR-012 and new criteria (step 1) |

Three more points, each with its rule already: no tool or command deletes, changes permissions or shares (OQ-026,
AC-G-07-2); every change an agent makes is a version that can be restored (FR-D-05), merged into the live document as
other editors' are, anchored by the passage it quotes, so a member's typing at the same time is never lost; a refused
request says why in words the agent can act on (FR-G-14), the same words for MCP and the command line.

## What it checks again

decision-7 (the MCP SDK v2, Streamable HTTP, bearer tokens) was accepted 2026-10-03; the SDK went from 2.0.0 to 2.3.1 by
2026-10-05 and moves fast (`implementation-plan.md`'s risks). Step 2 reads its release notes and the revision
2026-07-28, and corrects decision-7 by a new decision if either changed what it says.

## Criteria

AC-G-07-1 to AC-G-07-3, AC-G-08-1, AC-G-09-1, AC-G-10-1, AC-G-10-2, AC-G-14-1, AC-G-14-2, AC-G-15-1, AC-G-02-2, NFR-012
for the MCP server and the command line, AC-C-16-1 and AC-C-16-2 for locks, and the criteria step 1 adds for sections, passages, the command line, the
OpenAPI document and the token budget.

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a, and with each token scope.

**Exit:** a member makes a read-only token and a read-and-write one, each shown once; an agent with the first, over MCP
from another machine, is offered only the reading tools, searches, reads a long document's outline and one section, and
is refused a change in words it can act on; an agent with the second, over the command line with its skill, replaces a
passage in a document a member has open, who sees the change arrive as the agent's; the history and the audit show the
agent with its member, in a bound git collection the commit too; a revoked token is refused at once; the token budget
holds; the token pages in the agreed design, in Italian and English, by keyboard, at 360 px.

## Steps

| # | Step | Criteria | Decision | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first**: FR-G-07 (markdown, outline, section, passage), new FRs for the command-line client and its skill, the token in the environment, the OpenAPI document; the token budget as an NFR; their criteria; the owner approves | — | — | `doclint.py trace`; the owner's word |
| 2 | **The command-line client's decision**, and decision-7 checked again (the SDK's release notes, the revision 2026-07-28) | — | the command-line client's; decision-7 or its successor | The owner's acceptance |
| 3 | **Tokens on the server**: `mcp_tokens` (migration), create, list with last use, revoke; a bearer token accepted beside the session on the routes open to agents, scoped, checked on every request; the agent named in the audit | AC-G-10-1 to AC-G-10-3, AC-G-09-1 for the audit | decision-7 | Server tests, the matrix |
| 4a | **The agent reads, in the API**, one module the routes call (the core above): a document as markdown, its outline, one section; search by passages; a document's comments; the tree; the OpenAPI document served | AC-G-07-3, AC-G-07-4 for reading, AC-G-07-6, AC-G-14-2 for reading, AC-G-21-1 | — | Server tests, the matrix |
| 4b | **The agent writes, in the API**, in the same module: a passage or a section replaced, merged into the live document as the agent, named in the version's authors and present while it writes; a comment; mentions only where the token allows them | AC-G-07-1, AC-G-07-4 for replacing, AC-G-07-5, AC-G-09-1 for the history, AC-G-14-2 for the refusal, AC-G-22-1 | — | Server tests, the matrix |
| 5 | **The MCP server** at `/mcp`, a thin adapter over step 4: the tools the token allows, each described briefly; the rate (NFR-012) | AC-G-08-1, AC-G-14-1, AC-G-14-2, AC-NFR-012-2 | decision-7 | Server tests with the SDK's client |
| 6 | **The command-line client and its skill**, a thin adapter over step 4, served by the server | Step 1's command-line criteria | the command-line client's | Tests of the client against a test server |
| 7 | **Tokens in the interface**: make, list, revoke from the account menu, the token shown once, mentions allowed or not; the agent shown in history, audit, presence, the comments rail (`comments.author_agent`, step 4b) and its card (FR-E-15) | AC-G-10-1 in the interface | — | Stories with axe; the catalogue republished |
| 7b | **Locks on documents**: lock, extend, end; the editor and the agent's operations refused while locked; the document shows who and until when; an administrator ends one, audited | AC-C-16-1, AC-C-16-2 | — | Server tests, the matrix; stories with axe; the catalogue republished |
| 8 | **Git and the budget**: an agent's version committed in a bound collection (AC-G-02-2); the binding's MCP configuration and instructions file (FR-G-15); the token budget measured and its test | AC-G-02-2, AC-G-15-1, the budget's criterion | — | Server tests; the budget's test |
| 9 | **End to end and closure**: the exit on every browser and size, an agent over MCP and one over the command line; S8 closed | The exit's criteria end to end | — | `make verify`; S8 closed (AGENTS.md §12.2) |

## Evidence

| Step | RED | GREEN |
|---|---|---|
| 1 | — (requirements only) | 2026-11-26: FR-G-07 (outline, section, passage, pages, the 100,000-character limit), FR-G-08, FR-G-10 (read by default, expiry), FR-G-20 to FR-G-22, FR-C-16 (locks), NFR-012 per token, NFR-051, their criteria and UC-022; reviewed before approval (only what a change replaces alters, a section no longer found, mentions in documents too); approved by the owner 2026-11-26; `doclint.py trace` and `check` pass |
| 2 | — (a decision) | 2026-11-26: decision-30 (the command-line client one ES module bundled from the workspace, for Node 22 or later, served with its skill file by the system, of the server's release) accepted by the owner; decision-7 checked again against SDK 2.4.0 and the 2026-07-28 revision, standing |
| 3 | 2026-11-26: `tokens.test.ts`, 6 of 6 failing (404: no `/api/tokens`; 401: no bearer) | 2026-11-26: 6 of 6 passing: AC-G-10-1 (shown once, revoking one stops only it, last use listed), AC-G-10-2 (`token-reads-only`), AC-G-10-3 (read by default, `token-expired`), AC-G-09-1 for the audit (`actor_agent` the token's name), and the matrix (each member only their own tokens, no session 401, a token kept off routes not open to agents and off its own management). The history and presence moved to step 4, where an agent first changes a document |
| 4a | 2026-11-26: `agents.test.ts`, 6 of 6 failing (404: no `/api/agent/…`, no `/api/openapi.json`) | 2026-11-26: 6 of 6 passing: AC-G-07-4 for reading (the outline with section identifiers, one section alone, a section gone answered with the outline, 150,000 characters answered with the outline), AC-G-14-2 for reading (`mayChange`, `mayComment`), AC-G-07-6 (ten, `next`, a hundred gives fifty), AC-G-07-3, AC-G-21-1, and the matrix; search's query made a function for both routes. Step 4 split in two (reading, writing) for its size |
| 4b | 2026-11-26: `agent-writes.test.ts`, 7 of 7 failing (404: no `PUT /api/agent/documents/{id}`, no agent comments) | 2026-11-26: 7 of 7 passing: AC-G-07-1, AC-G-14-2 for the refusal (`no-edit-right`), AC-G-07-4 for replacing (one section alone; one gone 409 `no-such-section`, the adapters add the outline), AC-G-07-5 (a passage replaced while a member types: their typing and a centred paragraph kept; 409 `passage-not-once` with 2 and 0; the version before restored), AC-G-09-1 for the history (`version_authors.agent`, the audit's `actor_agent`), AC-G-22-1 (mentions plain without the token's `mentions`, migration 0046; a mention by a token allowing them notified), and the matrix (a read token refused, a document not readable 404, the agent present while it writes; the agent's comment route in `no-leaks.test.ts`). A version's author may be a member through an agent; comments written through one function for both routes |
| 5 | 2026-11-26: `mcp.test.ts`, 5 of 5 failing (404: no `/mcp`) | 2026-11-26: 5 of 5 passing with the SDK's own client (`@modelcontextprotocol/client` 2.4.0, server 2.4.0, decision-7): AC-G-08-1 (a token connects and uses a tool; none, or one revoked, refused), AC-G-14-1 (five reading tools for a read-only token, eight for one that writes, each described with an object of inputs), AC-G-14-2 (`mayChange` false, `mayComment` true; a change refused naming the edit permission), AC-NFR-012-2 (over the changes' limit, refused with the seconds to wait, still reading, another token unaffected), and writing through the tools (a document created and filled by `append`, a passage found twice told with the count, a section gone told with the outline). Each tool is one request to the routes with the same token, so MCP, the command line and the API refuse and count alike; the SDK's Fastify adapter was not needed. Deviation from decision-7's consequences, recorded: the token is checked by `identity` (step 3) and `Origin` by the app's cross-site check, both already on every route, rather than by the SDK's `bearerAuth` and `originValidation`. FR-G-07 gains markdown added at the end, approved by the owner with the merge |
| 6 | 2026-11-26: `cli.test.ts`, 3 of 3 failing (no client, no `/agents/…`) | 2026-11-26: 3 of 3 passing against a server listening, the client built by Vite as the release builds it, downloaded from the system and run by Node: AC-G-20-1 (a document created and filled, its outline, a section, a passage replaced, a search; the edit refusal in `refusalWords`' words, as the MCP server's; a section gone told with the outline; without `HOMELAB_TOKEN`, refused naming it; the token in no output, no file written), AC-G-20-2 (a client of release 9.9.8 against 9.9.9-test refuses, saying to download it again from the address), the skill file naming the address. The release and the address written into the file as it is served, so the client downloaded is always the server's; `/agents/` freed from the sign-in redirect; the image builds the client into `/app/agents` |
| 7 | 2026-11-26: `tokens.stories.tsx`, 6 of 6 failing (no page); the agent's card, its face among those present and its comment in the rail, 3 stories failing; the comments' `agent` in `agent-writes.test.ts` failing | 2026-11-26: all passing, with axe: AC-G-10-1 in the interface (two tokens listed with their access and last use; a third made, reading by default, mentions offered only to one that writes; shown once beside where an agent uses it, `/mcp`, `/agents/homelab.mjs`, `/agents/SKILL.md`, until dismissed; one revoked after saying it stops working), the page `/tokens` in the account menu; AC-E-15-1 (an agent's card names the member it acts for and that its token writes, opened from its face and its comment); AC-G-09-1 in the rail (a comment by an agent names it and its member). History, audit and presence already showed the agent (S4, S8 step 3). The card says the token writes without asking: an agent is only ever shown by what it changed or commented, which only a token that writes may |
| 7b | 2026-11-26: `locks.test.ts`, 2 of 2 failing (`expected 404 to be 200`: no lock route; an agent's change not refused); `lock.stories.tsx` failing (no view) | 2026-11-26: AC-C-16-1 (locked for 30 minutes: another editor reads "Locked by" with its time and may not edit, their open connection told read-only, their agent refused with who and until when, in `refusalWords`' words, the lock not taken over; ended by its editor, extended, then over by itself at its time, the clock moved), AC-C-16-2 (against agents only: members edit, every agent refused, its editor's too; against everyone but its editor's agents: theirs changes it; a collection administrator ends it, the editor told, the audit holding it; a reader may not), the matrix with the two routes; stories with axe: the notice for each case, the dialog (30 minutes against everyone by default; extended for an hour against agents), the notification. The lock applied in `documentAt`, so every route keeps to it; removed past its time by the real-time check of rights; the editor connected again when the member may edit again. Migration 0047 |
| 8 | 2026-11-27: `push.test.ts` AC-G-02-2 (`not within 15 seconds`: the commit named the member, the agent lost) and AC-G-15-1 (`Unexpected end of JSON input`: no `.mcp.json`) failing; `binding-form.stories.tsx`, 2 failing (no option) | 2026-11-27: AC-G-02-2 (an agent's version committed as `Review agent (for Writer)`, decision-25 point 4: the authors given to the git recorder as members or agents), AC-G-15-1 (the option on, `docs/.mcp.json` with `/mcp` and `${HOMELAB_TOKEN}`, `docs/AGENTS.md` with the client's address, no token in either, `AGENTS.md` not a document, the option shown in the binding; off, neither file; migration 0048), the binding form's option off by default, with axe; AC-NFR-051-1 passing at once, as a measure of steps 4 and 5 (the eight tools under 1,500 tokens counted as characters divided by four; one section of a forty-section document under a tenth of the whole). The agents' files written with the next commit, not one of their own, and left as they are when the option is turned off |
| 9 | 2026-11-27: `e2e/s8-exit.spec.ts` failing on its first run (the radio for writing intercepted by its label; the test's own fault) | 2026-11-27: the exit on every browser and size, 12 of 12: a member makes a read-only and a read-and-write token from the account menu, each shown once and never again on the page; the command-line client downloaded from the system writes a forty-section document; an agent over MCP with the first is offered the five reading tools, finds the document once indexed, reads its outline and one section; a change with it refused in words it can act on; the second replaces a passage while the member has it open, who sees it arrive with the agent among those present; the history and the audit name the agent with its member; the revoked token refused at once, the other still working; the tokens page in Italian, by keyboard, with axe. Deviation from the exit, recorded: an agent's commit in a bound git collection and the token budget are shown by the server's tests (`push.test.ts` AC-G-02-2 against a real git host, `mcp.test.ts` AC-NFR-051-1), not again end to end. `@modelcontextprotocol/client` 2.4.0, the server's test client already (decision-7), added at the root for the exit |
