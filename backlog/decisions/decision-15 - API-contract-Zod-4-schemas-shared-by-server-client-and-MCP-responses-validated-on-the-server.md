---
id: decision-15
title: >-
  API contract: Zod 4 schemas shared by server, client and MCP; responses
  validated on the server
date: '2026-10-05 08:37'
status: proposed
---
## Context

G4 small decision 15 (`.agent/decisions-pending.md`), the last one S1 needs. Open points it settles:

- the **schema library** that validates every request at the route (decision-10, point 6), each route
  with one content type;
- the **API description** (`docs/architecture/interfaces.md`) and whether the client is **generated**
  from it (`frontend.md` §8);
- **run-time validation of server responses in the client**, which the owner deferred to G3
  (2026-10-02) and is still open;
- the **MCP tools'** input schemas (decision-7);
- one error shape (`interfaces.md`); TypeScript 7 (decision-13, L-004).

Server and client live in one repository and ship together in one release (decision-8).

### Findings at primary sources (2026-10-04 and 2026-10-05)

1. **The MCP SDK v2 is built on Zod**: `@modelcontextprotocol/server` 2.3.0 depends on `zod ^4.2.0`,
   and tools declare `inputSchema: z.object(...)`; the SDK validates calls against it.
2. **Zod 4** (4.6.5) converts schemas to JSON Schema natively (`z.toJSONSchema`, targets Draft 2020-12
   and OpenAPI 3.0); some types cannot be represented (dates, maps, sets, transforms) and are avoided in
   the contract or mapped explicitly. A tree-shakable `zod/mini` exists for size-sensitive clients.
3. **fastify-type-provider-zod** 7.0.0 (June 2026, a community project with an active repository)
   supports Zod 4.2+, validates requests, **validates every response against its schema** through its
   serializer (a mismatch is a response serialisation error), and provides `jsonSchemaTransform` for
   `@fastify/swagger` (9.9.1) to produce an OpenAPI document from the same schemas.
4. **Fastify's native path** is TypeBox (`@fastify/type-provider-typebox` 6.1.0), JSON Schema compiled by
   Ajv; it would be a second schema library beside the MCP SDK's Zod.
5. **Generated clients** (`openapi-typescript` 7.13.0 with `openapi-fetch` 0.17.0) turn an OpenAPI
   document into types and a typed fetch client: worth it for clients outside the repository.
6. No TypeScript 7 incompatibility was found for Zod 4; TypeScript 7 is reported faster on heavy Zod
   type inference.

### Options

| Topic | Option | For | Against |
|---|---|---|---|
| Schemas | **Zod 4, one contract shared by server, client and MCP** | One library for routes, MCP tools and forms; types inferred once; JSON Schema and OpenAPI from the same source | Zod validation slower than Ajv-compiled schemas: irrelevant at our load |
| Schemas | TypeBox (Fastify native) | Ajv speed; JSON Schema native | A second library beside the SDK's Zod; two ways to describe the same shapes |
| Schemas | Valibot, ArkType | Small, fast | The MCP SDK takes Zod |
| Client | **Types from the shared contract, one typed fetch layer** | No generator to run or keep current; the client cannot drift from the server's types | Only fits a client in the same repository |
| Client | Generated from OpenAPI | Works for any client | A generation step with no consumer outside the repository yet |
| Responses | **Validated on the server, not again in the client** | Every response checked against its schema before it leaves; unknown fields stripped, so nothing undeclared leaks; one check, at the source | — |
| Responses | Also validated in the client | Catches a server that ships a wrong shape | Redundant with the server check for a client released with that server; costs bundle size and time |

## Decision

Proposed:

1. **Zod 4** is the one schema library. Each feature module has its **contract**: the Zod schemas of
   its requests, responses and errors, imported by the server and, as types, by the client. MCP tools
   use Zod schemas from the same contracts (finding 1).
2. The server validates **every request and every response** through `fastify-type-provider-zod`
   (finding 3). A response that does not match its schema is an error, never sent; undeclared fields
   are stripped. Tests fail on any such error.
3. The **API description** is an OpenAPI document generated from the same schemas with `@fastify/swagger`,
   checked in `make check` to build without unrepresentable types (finding 2); it documents the API, and
   no client is generated from it until a client outside the repository needs one.
4. The **client** imports contract types only (type-only imports, no Zod in its bundle for responses)
   through one typed fetch layer, the `api` module (`frontend.md` §3). It does **not** validate server
   responses at run time (answering the owner's open question, 2026-10-02): the server already checks
   every response, and client and server ship together. Forms may use the same schemas for their own
   input checks.
5. **Version guard** (NFR-044): every API response carries the release version; a client tab older than the
   server (open across an upgrade) is told to reload instead of calling with a stale contract. The
   persisted cache is cleared on a new release by its buster (decision-14).

## Consequences

- S1 adds `zod`, `fastify-type-provider-zod` and `@fastify/swagger`, pinned (decision-9);
  `frontend.md` §8 closes its open list once accepted.
- `fastify-type-provider-zod` is a community project: pinned, watched, and replaceable by a small
  adapter of ours over Fastify's validator and serializer hooks if it stalls.
- Response validation on the server costs a little time per response; measured with NFR-001 in S1.
- Not chosen: TypeBox (a second schema library), Valibot and ArkType (MCP takes Zod), a generated client
  (no consumer outside the repository), client-side validation of responses (redundant).

Sources (2026-10-04/05, primary): npm registry (`npm view` of zod, @modelcontextprotocol/server
dependencies, fastify-type-provider-zod, @fastify/type-provider-typebox, @fastify/swagger,
openapi-typescript, openapi-fetch, valibot, arktype, typebox); MCP SDK v2 documentation
(ts.sdk.modelcontextprotocol.io/v2/); Zod JSON Schema (zod.dev/json-schema) and Zod Mini
(zod.dev/packages/mini); fastify-type-provider-zod (github.com/turkerdev/fastify-type-provider-zod);
TypeScript 7 and Zod (noqta.tn/en/tutorials/typescript-7-project-corsa-go-compiler-migration-guide-2026).
