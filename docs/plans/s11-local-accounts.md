# S11: local accounts

Status: **Done 2026-11-25**, not yet released. Approved by the owner 2026-11-25 with its five proposals, the second as the owner changed it (groups offered from OIDC's). Task: task-116 (subtasks task-116.1 to task-116.8). Nothing stays open from it as a task; earlier and still open: task-117 (three tests that fail the gate at random), task-118 (the tests skipped on Windows run in a Linux container).

A slice added by the owner on 2026-11-25, outside the order of [implementation-plan.md](implementation-plan.md): homelab
can be used without an OIDC provider. An administrator gives members accounts with a username and a password kept by
the system itself, so installing homelab is enough to use it. The owner chose this (option B) over an outside OIDC
provider with passwords, such as Authelia (option A), after comparing both: A needs no code but a second service to
install and run, users kept in a file, and a sign-in page that is not homelab's; B makes homelab responsible for its
passwords. Every step that changes how the interface looks updates its stories and republishes the review catalogue
(`frontend.md`).

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What it reverses

The owner's rule of 2026-10-02 that sign-in goes only through the team's OIDC provider: CON-006, LD-002's consequence,
FR-A-01 ("there is no other way to sign in"), AC-A-01-2 ("there is none"), and the line of
[`out-of-scope.md`](../requirements/out-of-scope.md) on local passwords. An engineering change (AGENTS.md §8): step 1
changes them first, with the owner's word of 2026-11-25 as provenance; nothing about OIDC sign-in changes for an
installation that keeps it.

## What the owner decided (2026-11-25)

| Question | Owner's choice |
|---|---|
| Who makes accounts | **An administrator only**, who gives each its groups. No sign-up |
| OIDC and local accounts | **Each switched on by configuration, either or both**. With both, the sign-in page offers the provider's button and the password form |
| A forgotten password, with no e-mail | **An administrator sets a temporary password**, which the member must change at their next sign-in |
| The first administrator, while no account exists | **A page shown at the first start** |

## What the owner decides before the plan

The research for this plan (FR-A-01 to FR-A-06, FR-A-20, NFR-012, NFR-015, CON-006; decision-5 and decision-7;
`identity.ts`'s sign-in, sessions and members; the Members and groups page of S9b) found five points the choices
above do not settle. Each has a proposal.

| Question | Proposal | What it changes |
|---|---|---|
| The first-start page is open to whoever reaches the server first | **A one-time setup code**, written to the server's log at each start while no account exists, asked by the page before it makes the first administrator, and void once one exists (as Portainer and Jenkins do). Whoever cannot read the server's log cannot take it | A requirement (step 1); the setup endpoint (step 5) |
| A local account's groups, and who is an administrator | **Groups named by the administrator**, offered from the groups OIDC members have signed in with (the list roles are given from today), so a local account in `team-dev` gets what OIDC's `team-dev` gets; a new name may be typed, as when OIDC is off (owner, 2026-11-25); an OIDC member's groups still come from the provider at each sign-in (FR-A-03); one setting, the administrator group, for both (today `HOMELAB_OIDC_ADMIN_GROUP`, renamed `HOMELAB_ADMIN_GROUP`, the old name still read). A local account is a member like any other: roles, mentions, personal collections, emergency access, all unchanged | FR-A-03, FR-A-06 (step 1); the configuration (step 3) |
| What a password must be | **NIST SP 800-63B**: at least 12 characters, at most 128, any characters, no rules on their kinds, no forced change but the temporary one; a username of letters, digits, `.`, `_` and `-`, compared without case | A requirement (step 1) |
| Guessing passwords | **The address's rate** (NFR-012, as the collaboration ticket has) and **a pause per account**: after 10 wrong passwords in a row, that account refuses every attempt for 15 minutes, its administrators told; the answer never says whether the username exists | NFR-012 and a requirement (step 1) |
| How passwords are kept | **Node's own `crypto`, no new library**: argon2id, OWASP's first choice, is in `node:crypto` since Node 24.7 (scrypt, OWASP's second, there for longer); the decision checks its stability in Node 26 and OWASP's current parameters, and picks one | A new decision (step 2) |

Two more points, each with its rule already: an account an administrator disables, or whose password they reset,
loses its sessions at once, and its open documents close within seconds (task-114's check, extended to a member
without a session); an OIDC member and a local account with the same name are two members, never joined.

## Criteria

AC-A-01-1 and AC-A-01-2 as step 1 changes them, AC-A-04-1, AC-A-05-1 for a local account, and the criteria step 1 adds
for accounts, the temporary password, the first administrator and the pause.

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a.

**Exit:** homelab installed with no OIDC provider: the first administrator made from the first-start page with the
code from the log, and never without it; they give a member an account with groups; the member signs in with it,
reaches what their groups give, and is paused after 10 wrong passwords; an administrator resets a forgotten password,
the member changes it at their next sign-in; a disabled account signs in no more and its open document closes; with
both switched on, an OIDC member and a local one work side by side; no password is ever read back, logged or audited;
all of it in the agreed design, in Italian and English, by keyboard, at 360 px.

## Steps

| # | Step | Criteria | Decision | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first**: CON-006, FR-A-01 to FR-A-06, AC-A-01-2, `out-of-scope.md`, NFR-012; new FRs and criteria for local accounts, the temporary password, the first administrator and the pause; the owner approves | — | — | `doclint.py trace`; the owner's word |
| 2 | **The passwords decision**: how passwords are kept (argon2id or scrypt from `node:crypto`, their parameters, checked at current sources) | — | the passwords decision | The owner's acceptance |
| 3 | **Sign-in with a password on the server**: the configuration (OIDC, local accounts, either or both; the administrator group), `local_accounts` (migration), `POST /auth/password` making the same session as OIDC, the rate and the pause, changing one's own password | Step 1's sign-in and pause criteria | the passwords decision | Server tests, the matrix |
| 4 | **Accounts administered on the server**: make one with its groups, change its groups, set a temporary password, disable and enable; each audited without the password; sessions ended | Step 1's account and reset criteria | — | Server tests, the matrix |
| 5 | **The first administrator on the server**: the one-time code in the log while no account exists, the setup endpoint, void once an account exists | Step 1's first-administrator criteria | — | Server tests |
| 6 | **The sign-in pages**: the password form beside or instead of the provider's button, the first-start page, the change asked after a temporary password | Their criteria in the interface | — | Stories with axe; the catalogue republished |
| 7 | **The accounts in the administration**: on the Members and groups page, make an account, its groups, a temporary password, disable | Their criteria in the interface | — | Stories with axe; the catalogue republished |
| 8 | **End to end and closure**: the exit on every browser and size, with an installation that has no OIDC provider and one with both; S11 closed | The exit's criteria end to end | — | `make verify`; S11 closed (AGENTS.md §12.2) |

## Evidence

| Step | RED | GREEN |
|---|---|---|
| 1 | (documents) | 2026-11-25: CON-006, FR-A-01 to FR-A-03 and FR-A-06 say sign-in goes through the provider, local accounts or both; FR-A-21 to FR-A-24 (accounts, passwords and the temporary one, the first administrator with a code from the log, the pause); AC-A-01-2 changed, AC-A-02-2 and AC-A-21-1 to AC-A-24-1 added; the out-of-scope line removed; vision, scope, glossary, stakeholders and UC-001 aligned; NFR-012 already covers a password's sign-in; `tools/doclint.py trace` regenerated; approved by the owner 2026-11-25 and merged |
| 2 | (a decision) | 2026-11-25: decision-29 (passwords kept with Argon2id from `node:crypto`, OWASP's first configuration, a PHC string), its sources checked the same day (OWASP's cheat sheet, Node 26's documentation, one hash measured at about 21 ms); accepted by the owner 2026-11-25 |
| 3 | `passwords.test.ts`: `Cannot find module './passwords.ts'`; `config.test.ts` AC-A-02-2: `expected 'HOMELAB_OIDC_ISSUER: missing or not v…' to match /HOMELAB_LOCAL_ACCOUNTS/` | 2026-11-25: the provider's three settings together or none, `HOMELAB_LOCAL_ACCOUNTS`, at least one way, `HOMELAB_ADMIN_GROUP` for both (`HOMELAB_OIDC_ADMIN_GROUP` still read), named even beside other problems; `/auth/login` and `/auth/callback` only with a provider, a page without a session led to `/signed-out` without one, readiness checks the provider only with one; `local_accounts` (migration 0043); `POST /auth/password` opening the provider's kind of session (`openSession`, shared), one 401 for every refusal, a fixed hash for an unknown username, the pause after 10 wrong passwords for 15 minutes; `PUT /api/me/password`; passwords as Argon2id PHC strings (decision-29), kept out of the request log. Tests: AC-A-02-2 (configuration, and both ways side by side), AC-A-01-2 (local accounts only, and only the provider), AC-A-22-1, AC-A-24-1, NFR-015. The administrators told of a pause moves to step 4, which adds notifications about a member. `interfaces.md`, `data-model.md`, `deployment.md`, `homelab.env.example` updated; merged 2026-11-25 |
| 4 | `accounts.test.ts`, 5 of 5 failed: AC-A-21-1 `expected 401 to be 204` (no account made: no route), AC-A-21-2 `not within 2 seconds`, AC-A-22-2 `expected 404 to be 204`, AC-A-24-1 and NFR-015 the same | 2026-11-25: `/api/admin/accounts` (make, change name and groups, disable and enable, a temporary password), each audited in the change's transaction, never with a password; the first password a temporary one; a member with a temporary password refused everything but `GET /api/me` and changing it (`password-change-required`, `mustChangePassword`); a disabled account has no session; disabling and a temporary password end the sessions, and the real-time check now closes the connections of a member with no session left; the administrators told of a pause, a notification about a member (`account-paused`, migration 0044; the client leads it to the administration's members, its sentence in step 7); `GET /api/admin/members` with each local account. Tests: AC-A-21-1, AC-A-21-2, AC-A-22-2, AC-A-24-1, NFR-015; 417 server tests. `interfaces.md`, `data-model.md` updated; merged 2026-11-25 |
| 5 | `setup.test.ts`, 2 of 2 failed: `expected undefined to be true` and `expected undefined to be false` (no `/auth/setup`) | 2026-11-25: with local accounts on and no member in the administrator group at start, a one-time code (12 random bytes) written to the log as a warning; `GET /auth/setup` says whether it is still needed; `POST /auth/setup` with the code makes the first local account in the administrator group, signs it in and voids the code, compared in constant time; 403 with another code; 404 once an administrator exists by either way, a provider's member included; audited as `account.create`. NFR-014 now names the setup code as the one secret written to the log on purpose. Tests: AC-A-23-1 twice; 419 server tests. `interfaces.md` updated |
| 6 | `passwords.test.ts` and `sign-in.test.ts`, 3 of 15 failed: `expected { Object (status, code, …) } to deeply equal { provider: true, password: true }`, the same for `{ provider: false, password: true }` and `{ provider: true, password: false }` (no `/auth/ways`) | 2026-11-25: `GET /auth/ways`; a page with no session leads to `/sign-in` unless the provider is the only way; `/sign-in`, `/setup` and `/signed-out` open without a session whatever their query (the step 3 redirect to `/signed-out?returnTo=…` led to itself); the sign-in page with the password form, the provider's button, or both, and the first start offered while needed; the first-start page; the change of a temporary password shown before anything else, nothing else asked meanwhile; back to the page asked, on this site only. Stories with axe: 9 (AC-A-01-2, AC-A-02-2, AC-A-22-1, AC-A-22-2, AC-A-23-1, AC-A-24-1); `sign-in-data.test.ts`. `interfaces.md` updated; the catalogue republished |
| 7 | `passwords.test.ts` AC-A-22-1: `expected undefined to be true` and `sign-in.test.ts`: `expected { …(9) } to match object { name: 'Ada Example', …(3) }` (no `hasPassword` in `GET /api/me`) | 2026-11-25: `hasPassword` in `GET /api/me`; the account menu's *Change your password*, for a local account's member, to the page `/password`; on the Members and groups page, where local accounts are on, a column with each member's account, *New account* with the groups members signed in with offered and others typed, *Edit*, *Temporary password*, *Disable* and *Enable*, a username taken refused saying why; the sentence of `account-paused`, led to the members; the audit's words for `account.*`; FR-G-11 names the local accounts. Stories with axe: AC-A-21-1, AC-A-21-2, AC-A-22-1, AC-A-22-2, AC-A-24-1; `admin-members-data.test.ts`. `interfaces.md` updated; the catalogue republished |
| 8 | `accounts.test.ts` AC-A-21-3: `SyntaxError: Unexpected end of JSON input` (an administrator's own account disabled, 204 and no body) | 2026-11-25: S11's exit end to end on every browser and size (`e2e/s11-exit.spec.ts`), each run on its own server with local accounts only: the sign-in page without a provider, the first administrator made with the code from the log, an account made with a typed group, its temporary password changed before anything else, the account disabled and refused, every screen checked with axe. The exit found that an administrator could disable their own account, the last one locking everyone out with no code at the next start: refused with 409 `own-account` and not offered on the page (FR-A-21, AC-A-21-3, the owner's choice of 2026-11-25). `interfaces.md` updated; the plan closed |
