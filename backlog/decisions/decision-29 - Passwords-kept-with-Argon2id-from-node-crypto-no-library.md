---
id: decision-29
title: 'Passwords kept with Argon2id from node:crypto, no library'
date: '2026-11-25 11:31'
status: accepted
---
## Context

S11 ([`docs/plans/s11-local-accounts.md`](../../docs/plans/s11-local-accounts.md), step 2, task-116.2) adds local
accounts: a username and a password the system keeps itself (CON-006, FR-A-21 to FR-A-24, as the owner changed them on
2026-11-25). Until now no password ever reached the system: the OIDC provider kept them (decision-5). The system must
now store a password so that the database alone, copied or leaked, does not give it back (FR-A-22, NFR-014), check it
at sign-in in about the same time whether the username exists or not (FR-A-24), and never show, log or audit it
(FR-A-22).

What the sources say, checked 2026-11-25:

- **OWASP's Password Storage Cheat Sheet** puts **Argon2id** first, with at least 19 MiB of memory, 2 passes and a
  parallelism of 1 (or the equivalent 46 MiB with 1 pass, 12 MiB with 3, 9 MiB with 4, 7 MiB with 5); **scrypt** when
  Argon2id is not available, at N=2^17, r=8, p=1; bcrypt for legacy systems only (its input stops at 72 bytes); PBKDF2
  when FIPS-140 is required. A unique random salt per password; a pepper is defence in depth, kept outside the
  database, and helps nothing alone. It sets no maximum length for Argon2id and asks that any Unicode character be
  accepted. <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- **Node.js** has `crypto.argon2` and `crypto.argon2Sync` since v24.7.0, taking `argon2d`, `argon2i` or `argon2id`,
  the password, a nonce (the salt, at least 8 bytes, 16 or more advised), parallelism, tag length, memory in KiB,
  passes, and an optional secret (a pepper). In Node 26's documentation the functions carry no stability marking of
  their own, so the module's applies: *Stability: 2 - Stable*.
  <https://nodejs.org/docs/latest-v26.x/api/crypto.html>, `doc/api/crypto.md` on the `v26.x` branch. They rest on
  OpenSSL's Argon2 (OpenSSL 3.2 and later); the image's Node (`node:26.10.0-trixie-slim`, decision-8) bundles
  OpenSSL 3.5.
- **Measured** on the development workstation (Node 24.18, OpenSSL 3.5.7): one Argon2id hash at 19 MiB, 2 passes,
  parallelism 1 takes about 21 ms.

Alternatives considered: a library (`argon2` on npm, `@node-rs/argon2`) adds a native dependency, its build and its
supply chain (decision-9) for what Node now does itself; scrypt from `node:crypto` is OWASP's second choice and needs
128 MiB per hash at its recommended cost, more than Argon2id's 19 MiB; an authentication framework (Better Auth) keeps
its own tables and sessions, a second copy of decision-5's, and was set aside when the owner chose local accounts
(task-116).

## Decision

Accepted by the owner on 2026-11-25.

1. A password is kept as an **Argon2id** hash from **`node:crypto`'s `argon2`**, called asynchronously (on libuv's
   thread pool, never blocking the event loop), with no library: **19 MiB of memory (19456 KiB), 2 passes,
   parallelism 1, a 32-byte tag**, OWASP's first configuration, and a **16-byte random salt** of its own
   (`randomBytes`).
2. It is stored as one **PHC string**, `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>` in unpadded base64, so that the
   parameters travel with each hash: when they are raised, a password is hashed again with the new ones at its next
   right sign-in.
3. A password is compared with **`timingSafeEqual`**. A username that does not exist is checked against a fixed hash
   made at start with the same parameters, so that both answers take about the same time (FR-A-24).
4. A password is the text as typed, any Unicode character, 12 to 128 characters (FR-A-22), normalised to NFC before it
   is hashed, so that the same characters typed on two keyboards give the same hash; the 128 also bounds the work an
   attempt can cause.
5. **No pepper**: the hashes stay in the system's database, and the only secret kept apart from it is the key file of
   decision-28, in the same data directory and the same backup, which would add nothing against a copy of both. A
   pepper can be added later through `argon2`'s `secret` without changing a stored hash's form.
6. The password itself is never written anywhere but into the hash: not in a log line, an audit entry, an error, an
   answer, or the request log (the route's body is kept out of Fastify's logging).

## Consequences

- No new dependency: `node:crypto` already is the system's (decision-9's supply chain unchanged), and `engines` already
  asks for Node 26.
- Each sign-in costs about 20 ms of one thread-pool thread and 19 MiB while it runs; NFR-012's rate per address and
  FR-A-24's pause per account bound how many run at once.
- Raising the parameters later needs no migration: point 2's PHC string and the rehash at sign-in carry it.
- If a future Node build ships without OpenSSL's Argon2, `crypto.argon2` fails at start, not at the first sign-in:
  the server checks it once when local accounts are switched on.
- A test checks that the stored form is the PHC string above, that the same password gives two different hashes, that
  a wrong one is refused, and that no hash or password reaches an answer or the audit.
