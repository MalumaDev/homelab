# Backend

Status: Approved by the owner, 2026-10-05. Task: task-47.

How the server is written. The architecture is in [`../architecture/`](../architecture/README.md)
(modules: `components.md`; concerns: `cross-cutting.md`); the tools are fixed by decision-9 to
decision-15. This guide says how code uses them, and links to them instead of repeating them.

## 1. Rules already set

- **Modules by feature**, each owning its routes, MCP tools, domain logic and storage, with a small
  interface to the others (`components.md`, rule 1; KP-001).
- **Transport adapters are thin**: an HTTP route, a Hocuspocus hook or an MCP tool translates a request
  into one call to a domain module and holds no rule of its own (`components.md`, rule 6).
- **One permission check**: the `access` module decides who may read or edit, for every way in
  (`components.md`, rule 2; FR-A-09, FR-A-11).
- **One audit writer**, in the same transaction as the change it records; no audit, no change
  (`components.md`, rule 4; FR-D-09).
- **One storage layer per kind of data**; only it touches SQLite, git or attachment files
  (`components.md`, rule 3; decision-3).

## 2. Repository layout and a module's parts

The repository is a **pnpm workspace** (owner, 2026-10-05) with five packages under `packages/`: `server`, `client`,
`contract` (the Zod contracts, decision-15), `editor-schema` (`components.md`, rule 5) and `cli` (the command-line
client for agents, one bundled file the server serves, decision-30). `client`
and `server` depend on `contract` and `editor-schema`, never on each other; `cli` depends on `contract` alone.


Each server module keeps the same parts, so a reader knows where to look:

| Part | Holds | May import |
|---|---|---|
| contract | Zod schemas of its requests, responses and errors (decision-15) | `zod` only |
| routes, tools | Fastify routes and MCP tools: parse, call the domain, map the result | its contract and domain |
| domain | The rules: plain functions over the storage interface, no framework | its storage interface, other modules' interfaces |
| storage | The storage interface and its Kysely implementation | Kysely, the database types |

- A module imports another only through that module's interface, never its internals; the boundary
  rules of decision-13 enforce it, each proven on a violation fixture.
- The domain knows nothing of HTTP, Fastify, Hocuspocus or MCP: the same function serves every way in.
- The client imports the contracts as types only (`frontend.md` §8).
- **Identifiers** of stored things are UUIDs version 4 from `crypto.randomUUID()`: no dependency, not
  guessable, never reused; a link names the identifier, so it survives a rename or a move (FR-B-15).
  Tokens are not identifiers: they follow NFR-014 (owner left the choice to the agent, 2026-10-05).

## 3. Requests and responses

From decision-15 and decision-10:

- Every route declares its params, query and body, accepting one content type, and its responses: each
  success status and a `default` response with the one error shape (`interfaces.md`, Errors). The server
  refuses to start with a route that lacks them (NFR-016).
- Response schemas are `z.object`, never `z.looseObject` or `.passthrough()`: undeclared fields are
  stripped, a wrong shape is an error and is never sent (NFR-016).
- No type that JSON Schema cannot hold in a contract: dates are ISO strings (`z.iso.datetime()`) or a
  `z.codec`; the OpenAPI build in `make check` fails otherwise.
- Every API response carries the release version (NFR-044).
- One error handler builds every error response: status, code, violations, request ID; never a stack
  trace or an internal message (NFR-042).
- An absent value stays absent: optional fields are omitted, never filled with a made-up default.

## 4. Storage and transactions

From decision-11:

- Domain modules see the storage interface, never Kysely.
- Queries are typed: no `Kysely<any>` outside migrations, no `sql.raw` outside migrations (a check),
  no JSON path built from input.
- A change and its audit entry share one transaction, passed down explicitly; nothing opens a second
  transaction inside it.
- Migrations: numbered TypeScript files in `packages/server/src/storage/migrations/`, never changed once
  released, each run in its own transaction; the database types are generated from them
  (`pnpm --filter @homelab/server db:types`) and a test checks them.
- A change is confirmed to the member only after its transaction committed (NFR-030).

## 5. Security in every handler

- State-changing requests pass the Fetch Metadata and `Origin` hook (NFR-011, decision-5).
- Rate limits on sign-in, access requests, comments, uploads and MCP (NFR-012).
- Anything protected (attachments included) is served by our handlers after the permission check,
  never by a static route (decision-10, FR-C-11).
- Every endpoint and MCP tool gets an authorisation test for each role of NFR-015, in the change that
  adds it.
- Secrets come from configuration (`_FILE` variants), are never logged, and are compared in constant
  time (NFR-014).

## 6. Configuration, start and health

- The `config` module reads and checks every setting at start; the rest of the code receives a typed
  configuration object and never reads `process.env` (NFR-040, decision-8).
- Start order: configuration, backup, migrations, then listening; any failure stops the process with a
  message saying what is wrong (NFR-032, decision-8).
- Liveness and readiness answer as `deployment.md` says, with no personal data (NFR-041).

## 7. Logs

- Fastify's Pino logger, one JSON line per event, with the request ID (NFR-042).
- Never document content, secrets, tokens or personal data in a log line; the redaction list is
  tested (NFR-014).
- A log line states what happened and the identifiers needed to find it, not the data itself.

## 8. Work off the request path

Indexing, versions, git operations, exports and backups run in the `jobs` module, never inside a
request (`containers.md`, NFR-001 to NFR-003). A job is safe to run twice: on a restart, unfinished jobs
run again.
