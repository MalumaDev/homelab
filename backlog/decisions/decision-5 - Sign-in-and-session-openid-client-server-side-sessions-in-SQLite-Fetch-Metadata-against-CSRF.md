---
id: decision-5
title: >-
  Sign-in and session: openid-client, server-side sessions in SQLite, Fetch
  Metadata against CSRF
date: '2026-10-03 15:02'
status: accepted
---
## Context

G3 decision 5 (`.agent/decisions-pending.md`), after decision-1 (TypeScript on Node.js) and
decision-3 (one embedded SQLite database). It decides how members sign in, how their session is
kept, and how state-changing requests are protected.

Requirements:

- sign-in only through the team's OIDC provider, authorisation code flow with PKCE, no local
  passwords (FR-A-01, CON-006);
- any standards-compliant provider, set by configuration, with the groups claim and the
  administrator group configurable; the provider may change (FR-A-02, CON-006);
- identity and groups refreshed at every sign-in (FR-A-03); a session of a configured length, 8
  hours by default, returning to the page asked for (FR-A-04);
- sign-out ends the session in the system only (FR-A-05);
- HTTPS and a secure, HTTP-only, same-site cookie (NFR-010); every state-changing request protected
  against cross-site forgery (NFR-011); sign-in rate limited (NFR-012).

The legacy project used `openid-client` with a signed cookie that carried the claims (LD-002, LD-003).

### Libraries, checked on 2026-10-03

| Option | For | Against |
|---|---|---|
| **openid-client** (v6, by the author of `jose` and `oidc-provider`) | Certified by the OpenID Foundation for the relying-party profiles; actively maintained (a release in October 2026); discovery, PKCE, state and nonce, token validation; protocol only, so it brings no user tables or password features we must switch off; used by the legacy project | We write the session handling around it (a cookie and a table) |
| Better Auth, with its generic OAuth/OIDC plugin | Complete authentication framework; discovery and PKCE by default | Built around its own user, account and session tables and many sign-in methods we exclude (CON-006); groups for permissions need custom mapping; a large surface: a high-severity advisory was published for it in 2026 |
| Auth.js | Widely known | Framework-oriented; reported to be in security-only maintenance since moving under Better Auth |
| Passport with an OIDC strategy | Long history | An extra layer over `openid-client` with no gain |
| oidc-client-ts (sign-in in the browser) | No server code for the flow | Tokens live in the browser, within reach of any injected script; the server must still keep its own session |
| A provider-specific adapter | Simple for that provider | Ties us to one product, against CON-006 |

### Session, checked on 2026-10-03

| Option | For | Against |
|---|---|---|
| **Server-side session**: a random identifier in the cookie, the session in the database | Sign-out and revocation are immediate (delete the row); the cookie is about 32 bytes; no claims or groups in the browser | One lookup per request: negligible with SQLite on the same server |
| Signed stateless cookie or JWT (legacy) | No lookup | Cannot be revoked before it expires without a deny-list; carries the claims on every request |

### Cross-site request forgery, checked on 2026-10-03

Since late 2025 the OWASP CSRF cheat sheet lists **Fetch Metadata** (the browser's `Sec-Fetch-Site`
header) as a complete protection on its own, with origin checks or tokens as a fallback for browsers
that do not send it; `SameSite=Lax` on the session cookie adds a second layer.

## Decision

Accepted by the owner on 2026-10-03:

1. **openid-client** (v6) is the OIDC client: discovery from the configured issuer, authorisation
   code flow with PKCE, state and nonce, ID token validation (FR-A-01, FR-A-02). Only the issuer,
   the client credentials, the groups claim and the administrator group are configured; nothing
   names a provider (CON-006).
2. **Server-side sessions** in the system database (decision-3): the cookie holds a random
   identifier of at least 128 bits, `Secure`, `HttpOnly`, `SameSite=Lax` (NFR-010); the session row
   holds the member's subject, name, e-mail and groups from the latest sign-in (FR-A-03) and its
   expiry (FR-A-04). Sign-out deletes the row (FR-A-05). No provider tokens are kept beyond the
   sign-in itself.
3. **Cross-site forgery** is refused with Fetch Metadata on every state-changing request, falling
   back to an `Origin` check where the header is absent (NFR-011).
4. The return address after sign-in is accepted only if it belongs to the system (FR-A-04).
5. Sign-in attempts are rate limited per address (NFR-012); the limiter is part of decision 8's
   configuration.
6. The short-lived token that opens a real-time connection (decision-2) and the MCP tokens (FR-G-10)
   are separate credentials, derived from or checked against the same session and permission rules.

## Consequences

- We own a small piece of code: creating, reading and deleting sessions and the cookie. It is tested
  by AC-A-04-1, AC-A-04-2, AC-A-05-1 and AC-NFR-010-1.
- Changing provider is a configuration change only (AC-A-02-1).
- Tests and local development need an OIDC provider: a standards-compliant test provider runs in
  tests and on developers' machines only; production has no built-in accounts (CON-006). Which one
  is chosen at implementation.
- Not chosen: Better Auth (a framework whose excluded features and surface we would carry), Auth.js
  (maintenance), Passport (no gain), browser-side sign-in (tokens in the browser), provider adapters
  (CON-006), stateless cookies (no revocation).

Sources (2026-10-03): openid-client (npmjs.com/package/openid-client, jsr.io/@panva/openid-client);
certified implementations (openid.net/certification/certified-openid-connect-implementations/);
Node.js authentication in 2026 (workos.com/blog/top-authentication-solutions-node-js-2026,
noorix.com.au/blog/self-hosted-nodejs-authentication-comparison-2026/); Better Auth generic OAuth
(better-auth.com/docs/plugins/generic-oauth) and advisory (corgea.com/advisories/vulnerabilities/CVE-2026-67336);
Auth.js and Lucia (solodevstack.com/blog/tag/lucia); sessions against stateless tokens
(skycloak.io/blog/session-management-distributed-systems-cookies-vs-tokens-vs-server-side-sessions/,
blog.openreplay.com/authentication-strategy-web-app/); CSRF with Fetch Metadata
(blog.miguelgrinberg.com/post/csrf-protection-without-tokens-or-hidden-form-fields,
echo.labstack.com/middleware/csrf/).
