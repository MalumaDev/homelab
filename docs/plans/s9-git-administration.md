# S9: git sync and administration

Status: Approved by the owner 2026-11-10 with its five proposals as written. Task: task-108 (S9a's subtasks task-108.1 to task-108.12). **S9a done, 2026-11-24**; S9b to be planned. Open from S9a, as tasks: task-109 (the image's git against the flaws of 2026-11-10), task-113 (WebKit desktop under the full gate on Windows). Over SSH the exit runs against a real sshd in `ssh-docker.test.ts`, not in a browser: see step 11's evidence.

The ninth slice of [implementation-plan.md](implementation-plan.md): a collection, or one document's subtree, is bound
to a branch of an external git repository; every version recorded in it is pushed there, and what changes there is
brought in, on a call from the git host or when a reader asks. Members keep their own git credentials; an SSH host is
used only once an administrator approved its key. Then administration: the members and their groups, the
collections, the accent colour, the system's name and logo, emergency access to a personal collection and giving one
to another member. Every step that changes how the interface looks updates its stories and republishes the review
catalogue (`frontend.md`).

How each step is done: [`workflow.md`](../engineering/workflow.md) §2; how code is written:
[`backend.md`](../engineering/backend.md), [`frontend.md`](../engineering/frontend.md); how tests are
written: [`testing.md`](../engineering/testing.md).

## What the owner decides before the plan

The research for this plan (FR-G-01 to FR-G-06, FR-G-11, FR-G-12, FR-G-15 to FR-G-19, FR-A-18, FR-A-20, FR-B-16,
FR-B-17 and their criteria; OQ-034; decision-3 and decision-25; the prototype's git mark, credentials page and
administration; what S3b's git store already does; `legacy:server/content/binding-store.ts`,
`legacy:server/routes/api.ts:769-826`) found what the requirements and the prototype settle and five points they do
not. Each has a proposal.

Settled, built as written: S3b's git store is the base (decision-25): one repository per git collection under the
data directory, every version a commit by its member, changes found in the repository merged as FR-C-06 says (S3b
calls it on opening and on "Check now"; S9 calls the same code after a fetch). The prototype designs the git mark and
its details (FR-G-17), the member's credentials page (FR-G-18), and the administration's four tabs: Collections, Git
(bindings, their errors, trusted SSH hosts), Members and groups, Appearance (accent colour, name and logo).

| Question | Proposal | What it changes |
|---|---|---|
| S9 holds 17 requirements in two areas | **Two plans, as S5 and S6**: **S9a**, git sync (FR-G-01 to FR-G-06, FR-G-17, FR-G-18, the administration's Git tab, AC-F-01-2's synced repository; this plan's steps); **S9b**, administration (FR-G-11, FR-G-12, FR-G-16, FR-G-19, FR-A-20 with AC-A-18-4, FR-B-17), planned once S9a is done | implementation-plan.md's S9 row in two |
| Agents do not exist yet (S8): AC-G-02-1 has an agent's commit, FR-G-15 writes an MCP client configuration into the bound folder | **Their agent parts move to S8**: AC-G-02-1 keeps the member's commit, in S9a, and a new criterion of FR-G-02 the agent's, in S8; FR-G-15 with S8 | implementation-plan.md's S8 and S9 rows; a criterion for FR-G-02 (step 1) |
| Who binds a shared collection (OQ-034, still open in part) | **The system's administrators only**, as FR-G-01 says today; a personal collection's owner binds it with their own credentials (resolved 2026-10-07). Collection administrators do not bind: a binding chooses where documents are pushed, and an approved SSH host is the system's | OQ-034 resolved |
| Binding a part to a repository whose folder already holds files. Nothing says which side wins | **One side must be empty**: a part with no documents below it brings the folder's files in; a folder with no files receives the part's documents; both holding some is refused, saying which. The repository's history is never rewritten: the system works on a clone of the branch, joins its own history to it with one merge commit, and never pushes with force | A criterion for FR-G-01 (step 1) |
| Where the key that encrypts credentials lives (FR-G-04). decision-3 says the data directory | **A key file in the data directory**, made at the first start, readable by the server only (AC-NFR-014-2): the database alone, copied or leaked, holds no credential in clear. A backup holds both, as decision-3 already accepts | The decision (step 2) |

Two more points, each with its rule already, recorded for the decision: a push refused (a token that can no longer
write, the host down) loses nothing, the version stays a local commit and is pushed at the next version or the next
attempt, every 5 minutes, the error shown in the mark and the Git tab, as the prototype designs it; nothing is brought
in on a timer, only on the host's call and on request (FR-G-03).

## Criteria

In S9a: AC-G-01-1, AC-G-01-2, AC-G-01-3, AC-G-02-1 (the member's commit), AC-G-03-1, AC-G-03-2, AC-G-03-3, AC-G-04-1,
AC-G-04-2, AC-G-05-1, AC-G-06-1, AC-G-17-1, AC-G-18-1, AC-F-01-2 (the synced repository), and AC-G-01-4, which
step 1 adds (AC-G-02-2, an agent's commit, with S8).

Every new endpoint joins the authorisation matrix (NFR-015) with the roles of S2a.

**Exit (S9a):** an administrator binds a shared git collection and one subtree of a database collection to a
repository, each to its folder, with a credential they may use, over HTTPS and over SSH to an approved host only;
every version a member records reaches the repository as their commit; a change pushed to the repository arrives on
the host's call with the right secret, never with a wrong one, and on a reader's "Check now", at most once a minute,
merged with local work and never overwriting it; the owner of a personal collection binds it with their own token;
no one ever reads a credential back; a bound part is found and listed only by who may read it; all of it in the agreed
design, in Italian and English, by keyboard, at 360 px.

## Steps (S9a)

Each step is one subtask of the plan's task and one branch (`feature/s9a-<n>-<slug>`). "Starts from" is the first
failing test; "Verification" is what closes the step besides `make verify`. The tests' git host is the git command
line's own `git http-backend` behind a small Node server, on every platform; SSH is tested against a local `sshd` on
Linux only, in the container, as AC-NFR-014-2's test is (task-70.15).

| # | Step | Starts from | Closes | Verification |
|---|---|---|---|---|
| 1 | **Requirements changed first** (AGENTS.md §8), as the owner settles them above: OQ-034, FR-G-01's criterion for a folder holding files, FR-G-02's for an agent's commit, FR-G-15 with S8 | (documents) | — | Approved by the owner; `tools/doclint.py trace` |
| 2 | **A decision**: syncing with a remote through the git command line: credentials never in an argument or a URL (a token through `GIT_ASKPASS`, a key through `GIT_SSH_COMMAND` with strict host-key checking and the approved hosts as its only known hosts), AES-256-GCM with the key file, the host's call authenticated as GitHub, GitLab and Gitea send it, a bound folder's history joined by one merge, pushes retried; checked at sources | (decision) | — | Accepted by the owner |
| 3 | **Credentials on the server**: a member's HTTPS tokens and SSH keys, named, encrypted, never returned; renamed, shared with groups and members, unshared, deleted (listing the bindings it stops first) | `credentials.test.ts` AC-G-18-1, AC-G-04-1 | AC-G-18-1, AC-G-04-1 (server) | The matrix |
| 4 | **Trusted SSH hosts**: an administrator scans a host, sees its SHA-256 fingerprints, approves or removes it; a connection to a host not approved or whose key changed is refused | `ssh-hosts.test.ts` AC-G-05-1 (Linux) | AC-G-05-1 | The matrix |
| 5a | **Bindings of git collections on the server** (step 5 split in two, 2026-11-23): bind a shared git collection, or a personal one by its owner (created in git, refused until now); one side empty, the histories joined by one commit; change repository, branch, folder and credential; the test git host (`git http-backend` over HTTPS) | `git-remote.test.ts`; `bindings.test.ts` AC-G-01-2 to AC-G-01-4, AC-G-06-1 | Those, AC-F-01-2 | The matrix; the audit |
| 5b | **A database collection's subtree bound** (task-108.12): its documents become the folder's files, in a repository of the binding's own; not nested; a subtree's binding removed, its documents staying. Whether a document lives in git is decided today for its whole collection, in about six places, each to ask for the document | `subtree-bindings.test.ts` AC-G-01-1, AC-G-01-3 | Those | The matrix; the audit |
| 6 | **Push**: every version recorded in a bound part pushed, with the member as author, their own credential or the binding's; a refused push kept and retried, its error kept | `push.test.ts` AC-G-02-1, AC-G-04-2 | AC-G-02-1, AC-G-04-2 | — |
| 7 | **Bring in**: the host's call with the binding's secret, "Check now" for whoever may read the part, one check at a time, none within a minute of the last, merged as FR-C-06 | `pull.test.ts` AC-G-03-1 to AC-G-03-3 | Those | The matrix |
| 8 | **The git mark** as the prototype: wherever a bound part is listed or open, its details (more for an administrator), "Check for updates now" with its wait | Stories of each state | AC-G-17-1 | Stories with axe; the catalogue republished |
| 9 | **The credentials page** as the prototype: the member's own and those shared with them, add, rename, share, delete | Stories of each state | AC-G-18-1 (interface) | Stories with axe; the catalogue republished |
| 10 | **Binding in the interface**: the administration's Git tab as the prototype (bindings, those needing attention, trusted SSH hosts), and a personal collection's owner binding it from its page | Stories of each state | AC-G-01-1, AC-G-01-2, AC-G-05-1 (interface) | Stories with axe; the catalogue republished |
| 11 | **End to end and closure**: the exit end to end against the test git host, desktop and 360 px; S9a closed | The exit's criteria end to end | — | `make verify`; S9a closed (AGENTS.md §12.2) |

## Risks

| Risk | Mitigation |
|---|---|
| A credential leaks through a command line, a URL, an error message or a log | The decision's rules (step 2), and a test per path that greps arguments, errors and the audit for the secret |
| SSH cannot run on this Windows workstation's tests | Its tests on Linux in the container (step 4), HTTPS everywhere; the exit covers both in the container |
| A remote with a long history makes the first clone slow | A shallow clone is not enough for a three-way merge; measured at step 5, and recorded if it matters |

## Evidence

| Step | RED | GREEN |
|---|---|---|
| 1 | (documents) | 2026-11-10: OQ-034 resolved (the system's administrators bind shared collections); FR-G-01 says one side empty and the history never rewritten, AC-G-01-4; AC-G-02-1 two members' commits, AC-G-02-2 an agent's, with FR-G-15, in S8's row; `tools/doclint.py trace` regenerated; approved by the owner 2026-11-10 |
| 2 | (decision) | 2026-11-11: decision-28 accepted by the owner |
| 3 | 2026-11-23: `expected 404 to be 201` (`credentials.test.ts`, every test: no route); `Cannot find module './sealed.ts'` (`sealed.test.ts`) | `git_credentials` and `git_credential_shares` (migration 0036); `POST`, `GET`, `PUT`, `DELETE /api/credentials`, the owner alone changing one (403 to whom it is shared with, 404 to anyone else, an administrator included); values sealed with AES-256-GCM, the key made once in the data directory (`credentials.key`, mode 0600, never replaced); no value in an answer, a row, the audit or the logs (AC-G-04-1); the bindings a deletion stops listed with step 5, when bindings exist |
| 4 | 2026-11-23: `Cannot find module './ssh.ts'` (`ssh.test.ts`); `Cannot find module './git/ssh-hosts.ts'` (`ssh-hosts.test.ts`); then, against a real host, `expected false to be true` (`ssh-docker.test.ts`: the test host's image not built) | `ssh_hosts` (migration 0037); `POST /api/ssh-hosts/scan`, `POST`, `GET`, `DELETE /api/ssh-hosts`, administrators only, the host scanned again when approved (`host_key_changed`), each change audited and written to `<data directory>/ssh/known_hosts`; `sshCommand` as decision-28 point 6. AC-G-05-1 against a real sshd in a container (`src/test/sshd`, Docker running here since 2026-11-23, owner): refused not approved, made once approved, refused when the key changed; skipped where Docker does not run. Done before step 3's merge: task-110 and task-111, the gate's failures on WebKit desktop |
| 5a | 2026-11-23: `repository.fetch is not a function` (`git-remote.test.ts`); `expected 404 to be 201` (`bindings.test.ts`: no route) | The store reaches a remote as decision-28 says (a token in git's environment, any credential in git's words redacted, the host's askpass programs cleared: Visual Studio Code's was asked for a credential before); a remote fetched by its branch, joined by `commit-tree` with two parents, pushed without force; `git_bindings` and `collections.git_folder` (migration 0038), the folder a parameter of the tree recorder; bind, change, read and unbind a git collection, one side empty, synced at once (the remote's files brought in through the same merge as changes made outside); personal collections made in git. The bindings' and the remote's tests at 20 s, as every git test (the remote's first passed 5 s under the full gate). Its gate found task-81, task-112 and task-113 (browser contexts left open slowing WebKit), fixed and merged first, with Vitest's browser projects moved off the ports Windows reserves once Docker runs |
| 5b | 2026-11-24: `expected 404 to be 201` (`subtree-bindings.test.ts`, every test: no route) | A part is what one repository holds (`git/parts.ts`): a git collection, or the documents under a bound document of a database collection, in the binding's own repository (named by the bound document), the bound document itself staying in the database as the folder its subtree's files are laid out in; whether a document is in git asked of its part everywhere the collection was asked (the tree recorder, real time's profile, the export, a move, the document as read, which says `git` for the editor's profile); `git_bindings.git_head` and `git_folder` (migration 0039); `POST`, `PUT`, `GET`, `DELETE /api/documents/{id}/binding` and its check, as a collection's, by the same rule of who binds; a part inside a git collection or a bound subtree, or holding one, refused (`nested_binding`); a subtree unbound in its turn, its documents back in the database alone, its repository removed; a document does not move into or out of a bound subtree; the administration's list names a subtree's document, its story too; the catalogue republished |
| 6 | 2026-11-23: `not within 15 seconds` (`push.test.ts`, every test: nothing pushed) | The tree recorder tells its listeners of each commit a version or a change of the tree made, with its member, the work tracked for an orderly stop; the bindings push it at once through the same sync, each member's own credential of the binding's kind first when asked (the first by name), the binding's otherwise; a refusal kept as the binding's error and tried again with the next commit and every five minutes. The test host names the user of each call and refuses pushes when told; a test's server closed before its directory goes, so that no push outlives it |
| 7 | 2026-11-24: `expected 404 to be 401` (`pull.test.ts`, every test: no route) | `POST /api/git/hooks/{id}`, its body read as bytes and checked as GitHub, Gitea and Forgejo sign it or as GitLab sends its token, with the binding's secret, in constant time; `POST /api/collections/{id}/binding/check` for whoever may read; one check at a time per binding, joined by whoever asks meanwhile, none within a minute (`check_too_soon` and the seconds left), a call from the host in that minute put off to its end, never lost; both bring in through the same sync as a push, so a change to the lines a member is typing is kept with theirs, the overlap recorded and told (AC-C-06-1) |
| 8 | 2026-11-24: `expected 403 to be 200` (`bindings.test.ts`, AC-G-17-1: a writer could not read the binding) | `GET /api/collections/{id}/binding` for whoever reads the collection, `details` only for whoever may change the binding; the git mark on a bound collection's page as the prototype draws it, its details in a popover (repository, branch, last change brought in; to an administrator the folder, the credential's kind and name, the last push, call and error), the mark saying when it needs attention, "Check for updates now" with the wait counted down; six stories with axe, Italian; the catalogue republished (Version 11) |
| 9 | 2026-11-24: `expected { ...(8) } to match object { usedBy: [ ... ], ... }` (`bindings.test.ts`, `credentials.test.ts`: the listing named neither the bindings using a credential nor the members it is shared with) | The listing tells a credential's owner whom it is shared with, members by name, and the collections whose bindings use it; `/credentials`, reached from the account menu, as the prototype draws it: the member's own and those shared with them, never a value, a token (with an optional user name) or an SSH key added, renamed, shared through the access editor (members and groups, one level: may use it), deleted after saying which bindings stop; five stories with axe, Italian; the catalogue republished. The prototype's key pair generated in the system and a credential's host are left out: no requirement asks for them |
| 10 | 2026-11-24: `expected 404 to be 200` (`bindings.test.ts`: no list of the bindings for the administration) | `GET /api/bindings`, the shared collections' bindings, for administrators; `/admin/git` from the account menu, as the prototype's Git tab: the bindings, those whose pushes fail said first, each opening its collection, and the trusted SSH hosts, a host scanned, its fingerprints shown to be checked, approved or rejected, removed; on a git collection's page, "Connect to git…" for whoever may bind it (the administrators for a shared one, its owner for a personal one), the binding's settings from the git mark, its removal; once connected the webhook's address and secret shown once; twelve stories with axe, Italian; the catalogue republished. A shared collection is bound from its page, not from the Git tab: one form for both |
| 11 | 2026-11-24: `Test timeout of 90000ms exceeded` at `press(getByRole('button', { name: 'Connect to git…' }))` (`s9a-exit.spec.ts`, the two subtrees' tests: a document's page had no way to bind its subtree) | `s9a-exit.spec.ts`, on every browser and size, against the test git host over HTTPS that `e2e/serve.ts` starts beside the server (`serveGitHost`, split from the Vitest helper into `src/test/git-https.ts`; its bare repositories in `E2E_HOST_DIR`, made and read by the tests with git alone): an administrator adds her token, which no answer holds afterwards, and binds a new shared git collection, the webhook's secret shown once; two members' versions reach the repository, each as their commit; a change pushed there arrives on a reader's "Check for updates now", in Italian, a second check within the minute told when it may be asked; the host's call taken with the right secret and refused with a wrong one; the administration's Git page lists the binding, a member who cannot read the collection gets 404 for it; a database collection's subtree bound from its document's page, a document under it a file of its folder, a change pushed arriving on the host's call; the owner of a personal collection binds a subtree in it with her own token. A document's page now has the git mark for a subtree: "Connect to git…" for whoever may bind it, its binding's details, check and settings once bound (the binding's calls take a collection or a document). Nina, a reader of her own for the language (`developmentAccounts`). Over SSH the exit is not run in a browser: `ssh-docker.test.ts` connects to a real sshd in a container, refused until its key is approved and when it changes, and the plan's container run of the end-to-end tests skips the tests that reach a data directory or the test git host. 18 of 18 passed on their own |
