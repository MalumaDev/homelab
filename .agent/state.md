# State

Updated 2026-10-13.

## Phase

G5, implementation: the owner approved the G4 to G5 gate on 2026-10-05. S1, the design iteration (D) and
S2a (permissions and tree, task-60) and S2b (sharing and organising, `docs/plans/s2b-sharing-organising.md`, task-70) are done; S3 comes next.

## Where work stands

- `main` holds every G4 decision S1 needs, all accepted: decision-9 (Node 26; its point 2 superseded by decision-16, pnpm 12), decision-10
  (Fastify 5), decision-11 (Kysely), decision-12 (Vitest, Playwright, axe-core, oidc-provider),
  decision-13 (TypeScript 7, oxlint, Prettier), decision-14 (TanStack Router and Query), decision-15
  (Zod 4 contract, responses validated on the server, NFR-016, NFR-044). Their state is in
  `.agent/decisions-pending.md`.
- `docs/engineering/backend.md`
  and `testing.md` approved by the owner (pnpm workspace, UUID v4 identifiers, coverage shown not
  enforced), task-47 *Done*.
- The S1 plan (`docs/plans/s1-walking-skeleton.md`), **approved** 2026-10-05, 13 steps,
  subtasks task-48.1 to task-48.13 (*To Do*); task-48 *In Progress* until S1 is done. OQ-032 resolved
  into personal collections, invitations and emergency access (FR-B-16, FR-B-17, FR-A-19, FR-A-20,
  FR-A-06 changed); the release suite (AC-A-02-1) moved to S10. No branch open.

## Next

1. S1 is on `main` and closed (plan Done, 2026-10-06; task-48 *Done*). No branch open.
2. Open from S1, as tasks: task-52 (Lingui's native macro transform), task-53 (Caddy's latest release), task-54
   (the `braces` audit exception).
3. The design iteration (D) is done (2026-10-07, task-55): direction A (decision-17) and the clickable
   prototype `docs/design/shell.html` agreed; the requirements it added are assigned to S2, S5 and S9 in
   `implementation-plan.md`. Open: task-59 (emoji decisions), OQ-034 (in part), OQ-035.
   Next: S2 split in two (S2a permissions and tree, S2b sharing and organising; templates and
   descriptions to S3, access requests to S5); the S2a plan `docs/plans/s2a-permissions-tree.md` approved
   2026-10-07 (task-60, subtasks task-60.1 to task-60.11). S2a closed 2026-10-08 on `feature/s2a-11-closure`, awaiting merge. Open from it, as tasks: task-61 (the client size budget), task-63 (the screen-reader walkthrough of NFR-020), task-64 (renaming a collection from its page), task-65 (the sidebar as a drawer at phone width).
   Next: the S2b plan `docs/plans/s2b-sharing-organising.md` (task-70), approved 2026-10-08, subtasks task-70.1 to task-70.12 (sharing and organising: public links, archive and trash, tags, export and import,
   icons; task-65 as step 1).
   S2b closed 2026-10-08 (plan Done, task-70 Done) on `feature/s2b-13-closure`, awaiting merge. Open from it, as tasks: task-70.14 (Lucide's keywords), task-70.15 (the bundled Caddy, `make e2e-image`), task-71, task-72, task-73. Next: the S3a plan `docs/plans/s3a-editor-realtime.md` (task-74), approved 2026-10-08 with S3 split into S3a (editor and real time) and S3b (git collections); subtasks task-74.1 to task-74.12; on `plans/s3-editor-realtime`, awaiting merge. Step 1: decision-21 (editor libraries; the editor's state stored, markdown made from it) accepted 2026-10-08 on `decisions/decision-21-editor-libraries`, Decision-21 merged. Steps 1 to 3 merged; FR-B-24 (a document exported as HTML or printed to PDF) approved 2026-10-12, in step 8. Steps 1 to 4 merged, with task-73 (the end-to-end suite steady). Step 5 (versions, task-74.5) on `feature/s3a-5-versions`, awaiting merge. Step 6: decision-22 (attachments, SVG inline, and the app's security headers, found missing) accepted 2026-10-12 on `decisions/decision-22-attachments`, awaiting merge. Next: step 7, attachments. Open from step 11: task-70.14 (Lucide's keywords, a decision first). Step 7 (attachments, task-74.7) on `feature/s3a-7-attachments`, `make verify` passed 2026-10-12, awaiting merge: the server (upload, type from the bytes, sandboxed serving, share images, cover, files kept while referred to), the strict CSP enforced, the editor's images and files; open from it: task-75, task-76, and decision-22's CSP nonce and helmet 13.1.1 (`.agent/decisions-pending.md`). Step 7 merged; decision-23 (the CSP as built, superseding decision-22) and decision-24 (`@tiptap/static-renderer`) accepted and merged 2026-10-12. Step 8 (the document drawn from its JSON: share page, HTML export, print, task-74.8) merged 2026-10-13; step 9 (templates, task-74.9, each a document of its own) merged 2026-10-13; step 10 (collection descriptions, task-74.10) merged 2026-10-13; step 11 (NFR-003 measured, task-74.11: max 40 ms under load) merged 2026-10-13; S3a closed 2026-10-13 (plan Done, task-74 Done) on `feature/s3a-12-closure`, awaiting merge; `make verify` passed 2026-10-13; open from it: task-81 (`main.test.ts` past 5 s once), task-82 (keys typed before the connection arrives). S3a merged 2026-10-13. The S3b plan `docs/plans/s3b-git-collections.md` (task-84, subtasks task-84.1 to task-84.12) approved by the owner 2026-10-13 on `plans/s3b-git-collections`, with the owner's four choices (mentions as e-mail links, the member's name and e-mail as commit author, attachments in the repository, outside changes merged in S3b); merged. Step 1 (requirements changed first, task-84.1) merged 2026-10-13. Step 2: decision-25 (the git store) accepted 2026-10-13 on `decisions/decision-25-git-store`, awaiting merge. Next: step 3 (one file format for exports and repositories). Steps 3 to 6 merged 2026-10-13. Step 7 (real time over a repository, task-84.7) on `feature/s3b-7-realtime-git`, `make verify` passed 2026-10-13, awaiting merge: each version of a git document a commit by its authors, the document opened from its file, the editor's bar in the git profile. Step 7 merged 2026-10-13. Step 8 (attachments in the repository, task-84.8) on `feature/s3b-8-git-attachments`, `make verify` passed 2026-10-13, awaiting merge. Step 8 merged 2026-10-13, with AC-NFR-030-2 (task-85) and OQ-037 resolved (task-86, Saved means stored). Step 9 (the merge, task-84.9) on `feature/s3b-9-merge`, `make verify` passed 2026-10-13, awaiting merge; it records a deviation from decision-25 point 10 (words read in the full profile's markdown). Step 9 merged 2026-10-13. Step 10 split in two: 10a (the server: changes from outside brought in, overlaps, "Check now") on `feature/s3b-10-outside`, `make verify` passed, awaiting merge; open from it: task-87 (front matter changed outside). 10a merged 2026-10-13. 10b (the client: "Check for updates now", the overlap notice and the merge editor) on `feature/s3b-10b-merge-editor`, `make verify` passed, awaiting merge; open from it: task-88 (the editor's More story, now and then). 10b merged 2026-10-13. Step 11 (everything else a git collection holds, task-84.11) on `feature/s3b-11-git-collection`, `make verify` passed, awaiting merge. Step 11 merged 2026-10-13. S3b closed 2026-10-14 (plan Done, task-84) on `feature/s3b-13-links`, `make verify` passed, awaiting merge: step 12 (the exit test; one connection per page; the people field in WebKit) and step 13 (links between documents in files and archives). S3b merged 2026-10-14. The owner chose task-85 and task-86 before S4: task-85 (an orderly stop, AC-NFR-030-2) and task-86 (Saved once stored, AC-C-09-2) merged 2026-10-14. S4's plan (`docs/plans/s4-history-audit.md`, task-91) approved by the owner 2026-10-14 with its four proposals, on `plans/s4-history`, awaiting merge. Step 1 (requirements, task-91.1) approved by the owner 2026-10-14 and merged. Step 2 merged 2026-10-14. Step 3 (the difference, task-91.3) merged 2026-10-14. Step 4 (restore, task-91.4) written and its tests green, kept in `git stash` (`s4-4-restore`) while `make check` fails at random; the owner chose task-92 first. Task-92 on `feature/task-92-steady-e2e`: the Firefox failures are playwright#42731 (a page sending COOP same-origin, measured and reproduced, notes in the task); Playwright 1.63.0 to 1.64.0 (owner, 2026-10-14, a minimumReleaseAge exception for the last hours), `make verify` passed five runs in a row; awaiting merge. Merged 2026-10-14; AGENTS.md §12.1's `make verify-fast` for commits of documents only undone (owner, L-024): every commit joins `make check`. The minimumReleaseAge exception removed 2026-10-15, once 1.64.0 was 7 days old. Step 4 (restore, task-91.4) merged 2026-10-14. Step 5 (task-91.5) merged 2026-10-14. Step 6 (the history dialog, task-91.6) merged 2026-10-14, the catalogue republished. Step 7 (the audit read and exported, task-91.7) merged 2026-10-14, with the minimumReleaseAge exception removed. Step 8 (the audit's retention, task-91.8, and task-91.11) merged 2026-10-15. Step 9 (the audit page, task-91.9) merged 2026-10-15. S4 closed and merged 2026-10-15 (plan Done, task-91): the exit end to end, and three defects it found, two fixed (focus after a restore, the account menu left open). Task-95 (an editor told Read-only while a document opens), chosen by the owner before S5: FR-C-09 changed and AC-C-09-3 added, the bar says Opening… until the ticket is known, on `fix/task-95-opening`, awaiting merge. Task-94 and task-96 (two end-to-end failures seen twice each) measured on 2026-10-15: 23 full runs without them, closed by their criterion; six waits for a first Saved on opening given the owner's 15 s. Next: S5's plan.
4. The stemmer decision (listed as 19, then 21) waits for S6; decision-21 is now the editor's (accepted 2026-10-08). Decision-19 (export archive) accepted 2026-10-08. Decision-20 (emoji, Twemoji everywhere) accepted 2026-10-08.
5. PRODUCT.md at the root (task-66, 2026-10-08): the product record design work reads, written with impeccable's init; it links the requirements and never replaces them. DESIGN.md beside it (task-68): the visual system described from the client's tokens; decision-17 and `tokens.css` win over it.

## How the owner works with agents

- Reports in Italian; repository artifacts in English (AGENTS.md §2, §12).
- Decisions one at a time; each checked at primary sources before it is proposed (L-002), and often
  checked again in depth on request; the owner answers with "accetto …, merge e via con …".
- "merge" in the owner's words means: the agent merges into `main` and deletes the branch
  (AGENTS.md §13, workflow.md §5).

## Known gaps

- On the owner's machine `python3` is the Microsoft Store alias: run `make PYTHON=python verify`.
- The owner's reverse proxy is NetBird's (decision-8); its open points are checked at installation.
