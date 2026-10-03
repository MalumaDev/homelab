---
id: decision-7
title: >-
  MCP server: official TypeScript SDK v2, Streamable HTTP, personal bearer
  tokens
date: '2026-10-03 15:24'
status: accepted
---
## Context

G3 decision 7 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js), decision-2
(Yjs, Hocuspocus) and decision-3 (SQLite). Requirements:

- agents read collections, search, the tree, documents and comments, and create documents, change
  content and comment, within their member's permissions; never delete, change permissions or share
  (FR-G-07, OQ-026);
- over the network, from any machine, with a token (FR-G-08, OQ-027);
- personal tokens, named, read-only or read-and-write, shown once, stored hashed, revocable
  (FR-G-10); the agent learns from the server which tools it has and what it may do on a document
  (FR-G-14); a bound repository may announce the server (FR-G-15);
- every change recorded as the agent's, for its member (FR-G-09, CON-009); rate limits (NFR-012); an
  authorisation test per tool and role (NFR-015).

The legacy server was a local process started by the agent's own machine, read-only, four tools, one
token per user (LD-016).

### Findings at primary sources (2026-10-03)

1. **The protocol.** The current MCP specification is revision **2026-07-28**. It defines two
   transports, stdio (a subprocess on the agent's machine) and **Streamable HTTP** (each message a
   POST to one endpoint). This revision removed protocol-level sessions: the core is stateless
   request/response. A Streamable HTTP server **must** validate the `Origin` header (DNS rebinding)
   and **should** authenticate every connection. The older HTTP+SSE transport is deprecated.
2. **The SDK.** The official TypeScript SDK is tier 1. Its version 2, released with the 2026-07-28
   revision, is split into `@modelcontextprotocol/server` and `@modelcontextprotocol/client`, with
   adapters for Express, Fastify, Hono and Node's `http`; one endpoint serves 2026-07-28 clients and,
   optionally, 2025-era clients. It ships `bearerAuth` and `originValidation` middleware.
3. **Authorisation.** In the specification, authorisation is **optional**. A server that implements
   it over HTTP should follow the specification's OAuth 2.1 profile: protected-resource metadata, an
   authorisation server issuing tokens for this server, discovery, and client registration (Client ID
   Metadata Documents, or pre-registration, or the deprecated dynamic registration). Static bearer
   tokens are not that profile, but common clients (Claude Code, Cursor, VS Code) send a configured
   `Authorization` header. Caveat found in a client's issue tracker: a client ignores a configured
   header if the server **also** advertises OAuth.
4. **Writing into live documents.** Hocuspocus offers a server-side direct connection to a document
   with a `transact` method, so the server can apply an agent's change to the document others are
   typing in, as one Yjs change (decision-2).

### Options

| Option | For | Against |
|---|---|---|
| **Official TypeScript SDK v2, Streamable HTTP, personal bearer tokens** | Matches FR-G-08 and FR-G-10 as written; current protocol; works with the common coding-agent clients through a header, and with FR-G-15's configuration file; small to build | Not the specification's OAuth profile: clients that accept only OAuth cannot connect (finding 3) |
| SDK v2, Streamable HTTP, full OAuth 2.1 profile with the system as authorisation server (signing in through the team's OIDC provider) | Every conforming client connects, hosted ones included | An authorisation server to build and secure inside the system; the team's provider is not enough on its own, since clients need client registration it may not support; much more work |
| stdio, as the legacy project | Simple | A process on the agent's machine with access to the data: against FR-G-08 and the permission model |
| Another SDK or a hand-written server | — | The official tier-1 SDK exists in our language (decision-1) |

## Decision

Accepted by the owner on 2026-10-03, with tokens only for now (OQ-030):

1. The MCP server uses the official **TypeScript SDK v2** (`@modelcontextprotocol/server`), mounted
   in the system's server process through the adapter of the HTTP framework chosen at
   implementation.
2. One **Streamable HTTP** endpoint (for example `/mcp`), protocol revision 2026-07-28, with 2025-era
   clients also accepted while common clients move over; HTTPS only; `Origin` validated on every
   request; no stdio.
3. Agents authenticate with the member's **personal token as a bearer token** (FR-G-10): looked up by
   its hash, checked for revocation on every request, scoped read-only or read-and-write. The server
   does **not** advertise OAuth metadata, so that clients use the configured header (finding 3).
4. **Tools follow the token**: `tools/list` returns only the tools the token's scope allows, each
   with a description and its inputs; reading a document returns whether the agent may change it and
   comment on it; a refused call says why (FR-G-14). The first tool set: list collections, search,
   read the tree, read a document, read its comments, create a document, change a document's content,
   add a comment (FR-G-07). No tool deletes, changes permissions or shares (OQ-026).
5. **Writes** go through the same permission checks as the rest of the system, then into the live
   document through a Hocuspocus direct connection, converted from markdown with the shared editor
   schema (decision-1, decision-6); the change is recorded and audited as the agent's, for its member
   (FR-G-09, FR-D-08).
6. Every tool call is rate limited per token (NFR-012) and covered by the authorisation tests for
   both token scopes (NFR-015).

## Consequences

- Coding agents and editors (Claude Code, Cursor, VS Code and similar) connect through a header and
  the configuration FR-G-15 can write into a repository. **Clients that accept only OAuth**,
  typically hosted chat apps, cannot connect: the owner chose tokens only for now (OQ-030, 2026-10-03). Supporting them later is
  a new decision, adding the specification's OAuth profile beside the personal tokens.
- The SDK's `bearerAuth` and `originValidation` middleware are used rather than our own.
- The token table, its hashing and scopes live in the system database (decision-3).
- Not chosen now: the OAuth profile (see OQ-030), stdio (FR-G-08), other SDKs.

Sources (2026-10-03, primary): MCP specification 2026-07-28, transports
(modelcontextprotocol.io/specification/latest/basic/transports) and Streamable HTTP
(modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http); authorisation
(modelcontextprotocol.io/specification/latest/basic/authorization); official SDKs and tiers
(modelcontextprotocol.io/docs/sdk); TypeScript SDK v2 and 2026-07-28 support
(ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28); a client ignoring a configured header
when OAuth is advertised (claudeissues.com/issue/59467-http-mcp-client-ignores-configured-authorization-header-when-server-also-adverti);
Hocuspocus direct connection (app.unpkg.com/@hocuspocus/provider@3.2.2/files/dist/packages/server/src/types.d.ts).
