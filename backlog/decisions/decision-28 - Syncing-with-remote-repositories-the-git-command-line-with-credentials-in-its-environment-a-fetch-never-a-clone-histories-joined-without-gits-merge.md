---
id: decision-28
title: >-
  Syncing with remote repositories: the git command line with credentials in its
  environment, a fetch never a clone, histories joined without git's merge
date: '2026-11-11 13:07'
status: accepted
---
## Context

S9a ([`docs/plans/s9-git-administration.md`](../../docs/plans/s9-git-administration.md), step 2, task-108.2) binds
a collection, or one document's subtree, to a branch of an external repository (FR-G-01): every version pushed
(FR-G-02), changes brought in on the git host's call or on request (FR-G-03), over HTTPS with a token or SSH with a
key (FR-G-04), SSH only to an approved host (FR-G-05), credentials each member's own, encrypted, never returned
(FR-G-18), one side empty when binding and the history never rewritten (AC-G-01-4). Already settled: the git command
line, for its SSH (decision-3); decision-25's store (`execFile` with fixed arguments, an empty global configuration,
no hooks, `protocol.allow=never`, which "S9 allows `https` and `ssh` for its remotes", one writer per repository,
the member as author, a three-way merge of blocks done by the system); the key of the credentials in the data
directory (decision-3; `deployment.md`); refused pushes retried and nothing brought in on a timer (the plan, owner,
2026-11-10). Left to this decision: how a credential reaches git, how a remote is read and written, how a host's
call is authenticated, how credentials are encrypted, and git's version.

Checked at primary sources, 2026-11-11:

- **Git's flaws of yesterday.** Git 2.56.1 and its backports (2.55.1, 2.54.1, 2.53.1, 2.52.1, 2.51.3, 2.50.2), out
  on 2026-11-10, fix six flaws; their advice is to avoid the paths each one takes: recursive clones of untrusted
  repositories (CVE-2026-111760), cloning from an untrusted server, whose advertised `HEAD` of an empty repository
  can write outside the references (CVE-2026-113408), merging untrusted content (CVE-2026-105437, a heap overflow
  in large merges with many conflicts) or tags with several signatures (CVE-2026-114467), applying binary patches
  (CVE-2026-114469) and fast-import streams (CVE-2026-114466); "these precautions do not replace installing the
  fixes" ([GitHub blog](https://github.blog/open-source/git/git-security-vulnerabilities-announced-7/),
  [SecurityOnline](https://securityonline.info/git-security-vulnerabilities-cve-2026-111760-patched/)). Debian
  trixie, the image's base (decision-8), lists its `1:2.47.3-0+deb13u1` as vulnerable to CVE-2026-113408 today, no
  fixed package yet ([Debian security tracker](https://security-tracker.debian.org/tracker/CVE-2026-113408)). This
  workstation runs git 2.52.0, before the backport 2.52.1.
- **Credentials to git.** Without a helper, git asks `GIT_ASKPASS`, then `core.askPass`, then `SSH_ASKPASS`, then the
  terminal ([gitcredentials](https://git-scm.com/docs/gitcredentials)); an askpass is a program, so a script file
  per platform. `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>` and `GIT_CONFIG_VALUE_<n>` add configuration from the
  environment, overridden only by `-c` ([git-config](https://git-scm.com/docs/git-config), 2.56.1): a header such
  as `http.extraHeader` set there is in no argument and no file. A process's arguments are readable by every user
  of the machine; its environment by its own user only (`/proc/<pid>/environ`, mode 0400). GitHub's own
  `actions/checkout` passes its token as `http.extraheader`.
- **SSH.** With `StrictHostKeyChecking yes`, ssh "will never automatically add host keys" and refuses a host whose
  key is not in its known hosts; `UserKnownHostsFile` and `GlobalKnownHostsFile` name those files, `IdentitiesOnly`
  and `IdentityFile` the only key tried, `BatchMode yes` disables every prompt
  ([ssh_config](https://man.openbsd.org/ssh_config)). ssh reads a key from a file, not from the environment.
- **The host's call.** GitHub sends `X-Hub-Signature-256`, an HMAC-SHA256 of the body with the webhook's secret, to
  be compared in constant time ([GitHub](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries)).
  Gitea (and Forgejo, its fork) send the same header beside their own `X-Gitea-Signature`
  ([Gitea](https://docs.gitea.com/usage/webhooks)). GitLab sends the secret token in clear in `X-Gitlab-Token`, or,
  since 19.1, signs with a signing token GitLab generates (`webhook-signature`, Standard Webhooks)
  ([GitLab](https://docs.gitlab.com/user/project/integrations/webhooks/)).
- **Encryption.** Node's `crypto` has AES-256-GCM, authenticated, with additional data; no library is needed.

## Decision

Accepted by the owner on 2026-11-11.

1. **Git for remotes is decision-25's git, with `-c protocol.allow=never` kept and `-c protocol.https.allow=always`
   `-c protocol.ssh.allow=always` added for the calls that reach a remote**, and on each of them
   `-c transfer.fsckObjects=true` (a malformed object refused), `-c http.followRedirects=false`, `-c
   submodule.recurse=false`. No other protocol: no `http`, `git`, `file` or `ext`.
2. **A remote is fetched, never cloned.** A binding's repository is made with `git init`, and every read of the
   remote is `git fetch --no-tags --no-recurse-submodules -- <address> +refs/heads/<branch>:refs/homelab/remote`:
   an explicit reference, so no `HEAD` the server advertises is ever followed (CVE-2026-113408), and no tag
   (CVE-2026-114467). The address and the branch are checked when set: `https://` or `ssh://` (or `user@host:path`),
   no option-like text, a branch git accepts (`git check-ref-format --branch`).
3. **Histories are joined without git's merge.** What the remote brings is merged by the system, block by block, as
   decision-25 point 9 already merges changes made outside; the result is committed with `git commit-tree` with two
   parents, the system's last commit and the remote's, so the branch's history is kept whole (AC-G-01-4) and git's
   merge, `apply` and `fast-import` are never run (CVE-2026-105437, CVE-2026-114469, CVE-2026-114466). Binding a
   part to a branch joins the two histories this way once.
4. **Pushes never force.** `git push -- <address> HEAD:refs/heads/<branch>`; refused because the remote moved, the
   system fetches, merges as point 3 and pushes again, once; refused for any other reason (a credential, the host
   down), the versions stay local commits, nothing is lost, the error is kept for the git mark and the
   administration (FR-G-17) and the push is tried again at the next version and every 5 minutes.
5. **An HTTPS token reaches git in its environment only**: `GIT_CONFIG_COUNT=1`, `GIT_CONFIG_KEY_0=http.extraHeader`,
   `GIT_CONFIG_VALUE_0=Authorization: Basic <base64 of user:token>`, the user the credential's own, `git` when it has
   none; never in an argument, an address or a file. No askpass, no credential helper (`-c credential.helper=`).
6. **An SSH key reaches ssh as a file that lives for one call**: written, mode 0600, under
   `<data directory>/.git-isolation/keys/`, named by a random identifier, removed when the call ends, whatever its
   outcome; `GIT_SSH_COMMAND` is `ssh -F none -o BatchMode=yes -o StrictHostKeyChecking=yes -o
   UserKnownHostsFile=<approved hosts> -o GlobalKnownHostsFile=none -o UpdateHostKeys=no -o IdentitiesOnly=yes -o
   IdentityFile=<key>`, every path one the server made. The approved hosts are a file written from the database
   whenever an administrator approves or removes a host (FR-G-05); a host scanned with `ssh-keyscan` is shown with
   its SHA-256 fingerprints and used only once approved.
7. **Credentials are encrypted with AES-256-GCM**: a 32-byte key in `<data directory>/credentials.key`, made at the
   first start, mode 0600; a random 12-byte nonce per value; the credential's identifier as additional data, so a
   value moved to another row does not decrypt. The value is decrypted only in the call that uses it, never
   returned, never logged; an error from git is kept with any credential in it replaced by `***`.
8. **The host's call** is `POST /api/git/hooks/<binding id>`, with no session, accepted when it carries either
   `X-Hub-Signature-256` matching the HMAC-SHA256 of its body with the binding's secret (GitHub, Gitea, Forgejo) or
   `X-Gitlab-Token` equal to that secret (GitLab), each compared in constant time; anything else is refused, the
   same answer whatever was wrong. The secret is 32 random bytes, made with the binding, encrypted as point 7, shown
   to whoever may change the binding when made and when they ask to make a new one. The body is not read further: a
   call only asks for a check, which FR-G-03 already limits to one at a time and one a minute, so a replayed call
   does no more than a "Check now". GitLab's signing token, made by GitLab rather than by the system, is not taken.
9. **Git's version**: the server keeps refusing below 2.47.3, which cannot tell a Debian package fixed by a later
   revision; the image takes trixie's fixed git as soon as Debian publishes it (task-109), and points 2 and 3 keep the
   system off every path of yesterday's flaws until then and after.

## Consequences

- A credential is in no command line, address, file at rest in clear, answer or log; an SSH key is on disk in clear
  for one call, under the server's own user, in a directory closed to others (AC-NFR-014-2).
- The data directory now holds the key beside the encrypted values: the database alone, leaked, gives no credential;
  a backup of the whole directory does, as decision-3 accepted.
- Fetching without cloning, joining without merging and refusing tags cost a few more calls than `git clone` and
  `git pull`, and keep the system off the paths git's flaws take, whoever runs the server and whichever git it has.
- GitLab's newer signing token is not supported: GitLab is set up with its secret token, which it still sends;
  supporting the signed form is a later change if GitLab drops the token.
- Some hosts check the user name given with a token, others accept any; the credentials form of FR-G-18 offers
  one, optional.
- The tests' git host is `git http-backend` behind a Node server (HTTPS paths with a self-made certificate trusted
  only by the test's git), and an `sshd` on Linux only (the plan).
