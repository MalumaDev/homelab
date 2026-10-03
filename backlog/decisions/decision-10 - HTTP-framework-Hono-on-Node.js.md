---
id: decision-10
title: 'HTTP framework: Hono on Node.js'
date: '2026-10-03 20:56'
status: proposed
---
## Context

G4 small decision 10 (`.agent/decisions-pending.md`), needed by S1. The server process (decision-1,
Node.js 26 per decision-9) serves, on one port (decision-8): the JSON API, sign-in (decision-5),
static client files, attachments, Hocuspocus's WebSocket (decision-2) and the MCP endpoint
(decision-7). The architecture asks for thin transport adapters with no rules of their own
(`docs/architecture/components.md`, rule 6), one error shape (`interfaces.md`), CSRF protection by
Fetch Metadata with an `Origin` fallback on every state-changing request (decision-5), and a client
generated from the API description (decision 15, still open). The legacy project used Express 5
(LD-001).

### Findings at primary sources (2026-10-03)

1. **Hocuspocus** documents integration with Express, Koa and Hono (and Bun, Deno). On Express and
   Koa it mounts `crossws` on the server's `upgrade` event; Hono has native WebSocket support. Some
   extension hooks (`onRequest`, `onUpgrade`, `onListen`) do not fire outside Hocuspocus's own
   `listen()`.
2. **The MCP TypeScript SDK v2** ships adapters for Express, Fastify, Hono and Node's `http`
   (decision-7).
3. **Hono** runs on Node through `@hono/node-server`; WebSockets on Node now go through
   `@hono/node-server` with the `ws` package (`@hono/node-ws` is deprecated). It is TypeScript-first,
   uses the web-standard `Request`/`Response` (so routes can be tested without a listening server),
   and has built-in middleware for CSRF (`Origin` and `Sec-Fetch-Site`, but only for form-like
   content types), secure headers and body limits, plus Zod/Valibot validation and OpenAPI helpers.
4. **Fastify 5** (5.8 in 2026) requires Node 20 or later, is mature, fast, and validates with JSON
   Schema; Hocuspocus does not document a Fastify integration (the `crossws` route would apply).
5. **Express 5** is maintained and documented by Hocuspocus; its TypeScript types are community-made
   and it has no built-in validation or OpenAPI support. Measured with a real database behind the
   routes, the three frameworks converge: the framework is not the bottleneck.

### Options

| Option | For | Against |
|---|---|---|
| **Hono** on `@hono/node-server` | Documented by both Hocuspocus and the MCP SDK; typed routes; validation and OpenAPI helpers for decision 15; standard `Request`/`Response`, easy to test; built-in CSRF, secure headers, body limit | Runs on Node through an adapter; its CSRF middleware skips JSON bodies, so our own small check covers every state-changing request |
| Fastify 5 | Mature, plugin ecosystem, JSON Schema validation | No documented Hocuspocus integration; JSON Schema rather than the TypeScript-first validation the client generator would use |
| Express 5 | Familiar, documented by Hocuspocus, legacy choice | No built-in validation or OpenAPI; community types; slowest |

## Decision

Proposed:

1. **Hono** on `@hono/node-server` (Node.js 26) is the server's HTTP framework: API, sign-in, static
   client files, attachments, share links, webhooks, health.
2. **Hocuspocus** is attached through Hono's WebSocket support on the same server and port, following
   Hocuspocus's documented Hono integration; the hooks that need `listen()` are not relied on.
3. **MCP** is mounted with the SDK v2's Hono adapter, at `/mcp` (decision-7).
4. **CSRF**: a small middleware of ours applies Fetch Metadata, then `Origin`, to **every**
   state-changing request whatever its content type (decision-5); Hono's built-in CSRF middleware is
   not enough alone (finding 3).
5. **Validation** of every request body and parameter at the route, with the schema library chosen in
   decision 15, which also drives the API description and the generated client.
6. One **error handler** turns every error into the single error shape with the request ID
   (`interfaces.md`, NFR-042).

## Consequences

- Routes are thin adapters over the domain modules (components.md, rule 6), tested by calling the
  app with a `Request`, without a network.
- Decision 15 picks the schema library and the OpenAPI route (Hono's OpenAPI helpers are a candidate).
- If the Node adapter ever limits a measured NFR, Fastify is the fallback; the domain modules do not
  depend on Hono.
- Not chosen: Fastify (no documented Hocuspocus integration), Express (no validation or OpenAPI, weak
  typing).

Sources (2026-10-03, primary): Hocuspocus framework examples (tiptap.dev/docs/hocuspocus/server/examples);
MCP TypeScript SDK v2 (ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28); Hono on Node
(hono.dev/docs/getting-started/nodejs) and its CSRF middleware (hono.dev/docs/middleware/builtin/csrf);
Fastify LTS and v5 (fastify.dev/docs/latest/Reference/LTS/, fastify.dev/docs/latest/Guides/Migration-Guide-V5/);
frameworks compared (betterstack.com/community/guides/scaling-nodejs/fastify-vs-express-vs-hono/).
