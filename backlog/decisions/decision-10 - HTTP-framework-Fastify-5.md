---
id: decision-10
title: 'HTTP framework: Fastify 5'
date: '2026-10-03 20:56'
status: accepted
---
## Context

G4 small decision 10 (`.agent/decisions-pending.md`), needed by S1. The server process (decision-1,
Node.js 26 per decision-9) serves, on one port (decision-8): the JSON API, sign-in (decision-5),
static client files, attachments, share links, webhooks, health, Hocuspocus's WebSocket (decision-2)
and the MCP endpoint (decision-7). The architecture asks for thin transport adapters with no rules of
their own (`docs/architecture/components.md`, rule 6), one error shape (`interfaces.md`), CSRF
protection by Fetch Metadata with an `Origin` fallback on every state-changing request (decision-5),
rate limits (NFR-012), structured logs with the request ID (NFR-042), and a client generated from the
API description (decision 15, still open). The legacy project used Express 5 (LD-001).

First proposed as Hono; checked in depth at the owner's request (2026-10-03), the findings below
turned the proposal to Fastify.

### Findings at primary sources (2026-10-03)

1. **Governance and support.** Fastify is an OpenJS Foundation project with a published long-term
   support policy; version 5 needs Node 20 or later (5.8 in 2026). Hono has one lead maintainer and no
   support policy. Express 5 is maintained, with a slow release cadence.
2. **Runtime fit.** We run only on Node. Fastify and Express are Node-native; Hono reaches Node through
   an adapter, its strengths (edge runtimes, web-standard objects) do not help us.
3. **Hocuspocus.** It documents Express, Koa and Hono integrations; its Hono example uses
   `@hono/node-ws`, which Hono itself has deprecated. Fastify is not documented, but its official
   `@fastify/websocket` is built on `ws`, and Hocuspocus's `handleConnection` accepts any WebSocket:
   a short integration of ours.
4. **MCP SDK v2** ships adapters for Express, Fastify, Hono and Node's `http`.
5. **Official plugins.** Fastify's core plugins cover what our requirements name: `@fastify/rate-limit`
   (NFR-012), `@fastify/helmet` (security headers), `@fastify/cookie` (decision-5), `@fastify/websocket`,
   `@fastify/static`, `@fastify/multipart` (attachments, FR-C-10), `@fastify/swagger` (API description),
   type providers (TypeBox, JSON-schema-to-ts; Zod through a community provider). Its logger is Pino,
   built in (NFR-042). For Hono, rate limiting and Pino logging are third-party packages.
6. **Testing.** Fastify's `inject()` runs a request through the app without a network, as Hono's
   `app.request()` does.
7. **Vulnerabilities, all fixed.** Fastify: three in 2025–2026 letting a slightly altered
   `Content-Type` bypass body validation chosen by content type (one a regression of an earlier fix).
   Hono: three in 2026 letting repeated or encoded slashes bypass route-based authorisation in front of
   `serveStatic`. Express: none of comparable weight found for version 5.
8. **CSRF.** No framework gives our rule out of the box: Hono's middleware skips JSON bodies, and
   `@fastify/csrf-protection` is token-based. A small Fetch Metadata check of ours is needed either way.

### Options

| Option | For | Against |
|---|---|---|
| **Fastify 5** | Node-native; OpenJS governance and LTS policy; official plugins for rate limits, security headers, cookies, WebSocket, uploads, static files, API description; Pino logging built in; `inject()` testing; MCP adapter | Hocuspocus integration written by us (short); validation by content type had bypasses (fixed; we validate one content type per route) |
| Hono on `@hono/node-server` | TypeScript-first; Zod and OpenAPI helpers; MCP adapter; documented by Hocuspocus | Adapter on Node; single maintainer, no support policy; Hocuspocus's example on a deprecated package; rate limits and Pino logging third-party; static-file authorisation bypasses in 2026 |
| Express 5 | Familiar; documented by Hocuspocus; legacy choice | No built-in validation or API description; community types; slowest |

## Decision

Accepted by the owner on 2026-10-04:

1. **Fastify 5** on Node.js 26 is the server's HTTP framework, kept on its latest 5.x release.
2. **Hocuspocus** is attached through `@fastify/websocket` on the same server and port, handing each
   socket to Hocuspocus's `handleConnection`; an integration test covers connect, sync, read-only and
   refusal (FR-C-12).
3. **MCP** is mounted with the SDK v2's Fastify adapter at `/mcp` (decision-7).
4. Official plugins: `@fastify/rate-limit` (NFR-012), `@fastify/helmet`, `@fastify/cookie`
   (decision-5), `@fastify/multipart` (FR-C-10), `@fastify/static` for the public client files only;
   attachments and anything protected go through our handlers and the permission check, never a
   static route (FR-C-11).
5. **CSRF**: our hook applies Fetch Metadata, then `Origin`, to every state-changing request whatever
   its content type (decision-5).
6. **Validation** of every body and parameter at the route, each route accepting one content type;
   the schema library (and thus the type provider) and the API description are decision 15.
7. **Logs** through Fastify's built-in Pino, one JSON line per event with the request ID, secrets and
   document content redacted (NFR-014, NFR-042); one error handler gives the single error shape.

## Consequences

- Routes are thin adapters over the domain modules (components.md, rule 6), tested with `inject()`.
- Decision 15 chooses between TypeBox (Fastify's native type provider) and Zod (shared with the client
  and the MCP tool schemas) for validation and the API description.
- Fastify releases are followed closely, given the validation bypasses of 2025–2026.
- If Fastify ever limits a measured NFR, Hono is the fallback; the domain modules do not depend on the
  framework.
- Not chosen: Hono (adapter on Node, governance, third-party essentials), Express (no validation or
  API description, weak typing).

Sources (2026-10-03, primary): Fastify ecosystem and core plugins (fastify.dev/ecosystem/); Fastify LTS
(fastify.dev/docs/latest/Reference/LTS/) and v5 (fastify.dev/docs/latest/Guides/Migration-Guide-V5/);
Fastify at the OpenJS Foundation (openjsf.org/blog/fastifys-growth-and-success); Fastify advisories
(advisories.gitlab.com/npm/fastify/CVE-2025-32442/, advisories.gitlab.com/pkg/npm/fastify/CVE-2026-25223/,
advisories.gitlab.com/npm/fastify/CVE-2026-33806/); Hocuspocus framework examples
(tiptap.dev/docs/hocuspocus/server/examples); Hono on Node (hono.dev/docs/getting-started/nodejs) and
CSRF (hono.dev/docs/middleware/builtin/csrf); Hono advisories (github.com/advisories/GHSA-92pp-h63x-v22m,
github.com/advisories/GHSA-q5qw-h33p-qvwr); hono-rate-limiter (npmjs.com/package/hono-rate-limiter);
MCP TypeScript SDK v2 (ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28).
