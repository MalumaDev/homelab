# AGENTS.md

This file is the **authoritative agent governance document** for this repository.
It applies to every automated agent and every human contributor, regardless of
tool or vendor. Tool-specific files (e.g. `CLAUDE.md`) may only add integration
details that cannot live here, and must defer to this file.

---

## 1. Project purpose

`homelab` is a **greenfield reimplementation** of the problem solved by the
legacy project `homelab-v2`: a self-hosted knowledge base in which a team
writes, organises, discusses and searches nested documents, with access by group
and version history.

The authoritative, maintained statement of purpose is
[`docs/discovery/original-intent.md`](docs/discovery/original-intent.md) until
`docs/requirements/vision.md` exists; from then
on, `vision.md` wins.

`homelab-v2` is the **source of truth** for what the system does (owner,
2026-10-02). This project is still **not** a refactoring, migration, port or
continuation of the legacy codebase: its code is never copied, and how it was
built (stack, structure) is evidence, not a requirement.

## 2. Language policy

| Audience | Language |
|---|---|
| Every repository artifact (docs, requirements, ADRs, plans, code, comments, commit messages, agent instructions) | English |

The owner's answers and choices, when a document records them (an approval, a decision, a quoted reply), are
translated into English: no other language quotation in a repository artifact.

## 3. Legacy project policy

- Location: `../homelab-v2` (relative to this repository root).
- It is **READ-ONLY**. Allowed: read, search, analyse, cite.
  Forbidden: modify, reorganise, clean, commit, run its tooling in place,
  use it as a working directory, copy its code into this repository.
- Do not execute legacy code or tooling inside the legacy directory
  (`uv run`, `make`, tests…): even "read-only" commands can mutate local
  state such as virtual environments. If execution is needed, do it against a
  copy in a scratch location outside both repositories.
- **Never copy legacy data** (content roots, `data/`, `.tmp/`, user
  directories, tokens, credentials) into this repository. See §9.
- Cite legacy evidence as `legacy:<path>[:<line>]`, e.g.
  `legacy:server/routes/api.ts:86`.
- Legacy *documentation* is a claim, not a fact: it has been observed to
  contradict legacy code. When they disagree, record both and treat the code
  as describing actual behaviour and the docs as describing (possibly stale)
  intent.

## 4. Epistemic labels

Every statement in analysis, requirements and design documents that is not
self-evident must be classifiable as one of:

| Tag | Meaning |
|---|---|
| **[LF]** LEGACY FACT | Explicitly present in the legacy project (cite it). |
| **[II]** INFERRED INTENT | Reasonably inferred from legacy evidence (cite the evidence). |
| **[NR]** NEW REQUIREMENT | Intentionally accepted for the new system (needs an ID and provenance). |
| **[ND]** NEW DESIGN DECISION | Selected for the new implementation (needs a decision, §11.2, if significant). |
| **[OQ]** OPEN QUESTION | Needs clarification; tracked with an `OQ-###` ID. |

Never silently promote [II] to [NR]. Promotion requires either explicit human
confirmation or a recorded rationale in `docs/requirements/traceability.md`.

## 5. Phases and gates

| Gate | Phase | Exit artifact(s) |
|---|---|---|
| G0 | Legacy discovery | `docs/discovery/*` |
| G1 | Problem definition | `docs/requirements/vision.md`, `scope.md`, `stakeholders.md`, `out-of-scope.md` |
| G2 | Requirements baseline | remaining `docs/requirements/*` |
| G3 | Architecture baseline | `docs/architecture/*`, ADRs in `backlog/decisions/` (§11.2) |
| G4 | Implementation planning | `docs/plans/*` |
| G5 | Implementation | code + tests |
| G6 | Verification | test and review evidence |
| G7 | Release readiness | release checklist |

- The current phase lives in [`.agent/state.md`](.agent/state.md).
- **No gate is crossed silently.** Before proposing a transition, report:
  completed artifacts, unresolved questions, assumptions, risks,
  inconsistencies, readiness assessment.
- **The human decides** every gate transition.
- Until G4 is crossed: no production code (documentation tooling under `tools/` excepted), no scaffolding, no dependency
  installation, no technology selection outside an ADR with status *proposed*.

## 6. The agent loop

Every unit of work is one iteration of:

1. **OBSERVE** — read `.agent/state.md`, `.agent/decisions-pending.md`,
   and the documents relevant to the task.
2. **UNDERSTAND** — state phase, objective, known facts, assumptions,
   constraints, unresolved issues.
3. **PLAN** — smallest useful next step: objective, outputs, files affected,
   verification method, risks.
4. **CHALLENGE** — Is it necessary? Premature? Conflicting with an existing
   requirement? Introducing an unjustified assumption? Is there a simpler way?
   Are we solving the right problem? Revise if needed.
5. **EXECUTE** — only the approved scope, under its task, moved to *In Progress* (§11.1). For code, EXECUTE is the TDD step in
   [`docs/engineering/workflow.md`](docs/engineering/workflow.md) §2: see the test fail (RED, evidence
   recorded), smallest change to GREEN, REFACTOR, stage by path.
6. **VERIFY** — against requirements, acceptance criteria, architectural
   constraints, conventions, tests. Run the checklist in §7.
7. **REVIEW** — as if another engineer produced it: inconsistencies, missing
   cases, needless complexity, duplication, stale docs, drift, hidden
   assumptions, contradictions.
8. **IMPROVE** — record lessons in `.agent/lessons-learned.md`; update docs,
   requirements, ADRs, conventions or this file when justified (§8).

At the end of every meaningful iteration, run the **documentation coherence
pass** (§7.2) and update `.agent/state.md`.

### 6.1 When verification fails

Classify the failure (environment, defect, gate misconfigured, documents in
conflict, non-deterministic). Stop after at most three attempts and report.
Never make a check pass by weakening it: the full list is in
[`docs/engineering/workflow.md`](docs/engineering/workflow.md) §3.

### 6.2 Human interaction

Stop and ask the human when: requirements are ambiguous;
interpretations compete; an assumption materially affects the system; scope is
unclear; an architectural decision has significant consequences; legacy
behaviour conflicts with documented intent; a gate transition is proposed.

Present evidence, alternatives and consequences before asking. Prefer few,
high-impact questions. Do not disappear into long autonomous work.

## 7. Verification requirements

### 7.1 Per-iteration checklist

Run `make verify-fast` after each change and `make verify` before closing a
step; both must exit 0. `make docs` automates the link, ID and citation items
below (run `python3 tools/doclint.py trace` after editing requirements).

- [ ] Every non-trivial claim carries an epistemic tag or a citation.
- [ ] Every legacy citation resolves (file exists; line is approximately right): `make docs-legacy`,
      whenever a legacy citation is written or changed.
- [ ] New IDs are unique and follow the scheme in §10.
- [ ] No legacy documentation claim was repeated without checking it against
      legacy code.
- [ ] No technology, library or framework was named as a decision outside an ADR.
- [ ] No secret, credential or real personal data entered the repository.
- [ ] For code: the RED output of each step is recorded; files were staged by path.
- [ ] The relevant engineering guide in `docs/engineering/` was followed, or the deviation is recorded.
- [ ] Open questions discovered were added to the canonical
      `open-questions.md` (not scattered).

### 7.2 Documentation coherence pass

1. Identify documents affected by the new knowledge.
2. Check them for contradictions.
3. Update or delete obsolete statements.
4. Remove duplication; link to the single authoritative source instead.
5. Preserve traceability links.
6. Verify terminology against the glossary
   (`docs/discovery/domain-model.md` until `docs/requirements/glossary.md`
   exists).
7. Verify relative links.
8. Check decisions and requirements remain aligned.

## 8. Change control

- Changes to requirements after G2, architecture after G3, or this file at any
  time are engineering changes. For significant ones record in
  `.agent/decisions-pending.md` (or the relevant ADR): observed problem,
  current behaviour, proposed change, expected benefit, possible downside,
  validation method.
- Agents may propose loop/process improvements autonomously but must surface
  substantial governance changes to the human before applying them.
- Do not change the process for novelty; every change must address an
  observed problem or give a clear, checkable benefit.

## 9. Sensitive-data policy

The system holds users' documents, identities (OIDC claims, groups) and git
credentials.

- No sensitive data is committed to this repository: no secrets, credentials,
  tokens, or real users' names, e-mail addresses or content. Test fixtures must
  be synthetic.
- Do not paste real identifiers, tokens or credentials into documents, logs or chat.

## 10. Documentation rules

- Map of all documents: [`docs/README.md`](docs/README.md).
- How code is written, tested and shipped: [`docs/engineering/`](docs/engineering/README.md).
  Where a guide and this file disagree, this file wins and the guide is fixed.
- One authoritative source per concept; everything else links to it.
- Canonical open-question list: `docs/requirements/open-questions.md` (since G2);
  `docs/discovery/open-questions.md` is the frozen G0–G1 record.
- Stable identifiers:

  | Prefix | Used for | Canonical file |
  |---|---|---|
  | `LD-###` | Legacy decision / artifact analysed | `docs/discovery/legacy-decisions.md` |
  | `KP-###` | Known legacy problem | `docs/discovery/known-problems.md` |
  | `ASM-###` | Assumption | `docs/requirements/assumptions.md` (moved from `docs/discovery/` at G2) |
  | `OQ-###` | Open question | see above |
  | `CON-###` | Constraint | `docs/requirements/constraints.md` (moved from `docs/discovery/` at G2) |
  | `FR-<A–G>-##` / `NFR-###` | Requirements (letter = scope area in `scope.md`) | `docs/requirements/…` |
  | `UC-###` | Use case | `docs/requirements/use-cases.md` |
  | `decision-<n>` | Decision, architectural (ADR) or small | `backlog/decisions/` (§11.2) |

- IDs are never reused or renumbered; retired items are marked *Withdrawn*
  with a reason.
- A document marked *Frozen* is never edited again: what changed goes into the
  document that superseded it.
- Diagrams: Mermaid, in the document that owns the concept.

## 11. Project memory

`.agent/` holds lightweight continuity state, never authoritative content:

| File | Purpose |
|---|---|
| `.agent/state.md` | Current phase, last iteration summary, next step |
| `.agent/backlog.md` | Frozen on 2026-10-02: the list of iterations until then; what is to do is in Backlog.md (§11.1) |
| `.agent/decisions-pending.md` | Decisions awaiting the human, with links |
| `.agent/lessons-learned.md` | Process lessons and loop-change log |

Do not rely on conversational memory; persist what matters here or in the
canonical documents.

### 11.1 Tasks in Backlog.md

What is to do, its order and its state live in [Backlog.md](https://github.com/MrLesk/Backlog.md):
the `backlog/` directory of this repository, versioned with it, driven by the `backlog` CLI. Only its
tasks and decisions (§11.2) are used; every other how and why stays in the canonical documents
(`docs/`, `.agent/`), never in `backlog/docs`. An agent:

- Creates the task before the work starts (`backlog task create`): one parent task for a plan (named
  on the plan's `Status:` line as `Task: task-<id>`), with one subtask (`--parent`) per step that
  becomes one branch; one task for a request; one task labelled `bug` (`-l bug`) for a defect.
- Writes it in English for someone who does not know the repository: the outcome as title; context,
  acceptance criteria by id (`--ac`), and links to the plan and the requirements. Never a real
  identifier, personal data, a secret or a credential (§9).
- Moves it: *In Progress* when the work starts; *Done* when its branch is merged into `main`. A plan's
  parent task is *Done* when the plan is closed (§12.2).
- Names the task in every commit message of its branch (`task-<id>`).
- Edits tasks through the CLI, not by hand, and never deletes one: one no longer wanted is archived
  (`backlog task archive`), with the reason in its notes, on the owner's word.
- Leaves the order and the priority to the owner.

### 11.2 Decisions in Backlog.md

Every decision, an ADR or one too small for an ADR, is a Backlog.md decision: one file per decision in `backlog/decisions/`, ID `decision-<n>`,
created with `backlog decision create`. An agent:

- Fills the template's *Context*, *Decision* and *Consequences* sections, in English, and links the
  requirements and documents the decision rests on.
- Creates it with status `proposed`; only the owner's word moves it to `accepted` or `rejected`.
- Fills and corrects the sections of a *proposed* decision, and changes a decision's status, by
  editing its file by hand: the CLI creates decisions empty and cannot edit them. These are the only
  hand edits allowed in `backlog/` (owner, 2026-10-03).
- Checks a decision against current sources (alternatives, maturity, support) before proposing it,
  and cites them in the decision (owner, 2026-10-03; lesson L-002).
- Never rewrites an accepted decision: a new decision replaces it, and the old one's status becomes
  `superseded by decision-<n>`. Never deletes one.
- Follows this lifecycle (owner, 2026-10-05): one decision at a time, on its own branch
  (`decisions/decision-<n>-<slug>`) under its own task; proposed with its sources; when the owner asks
  for a deeper check, the findings are added to its *Context* and the proposal corrected in the same
  file; a requirement the decision adds or changes gets its FR, NFR or AC first (§8); on the owner's
  acceptance, one commit on the same branch sets `status: accepted`, writes "Accepted by the owner on
  <date>" in *Decision*, and updates `.agent/decisions-pending.md` and the documents it affects; then
  the branch is merged (§13) and the task set *Done*.


## 12. Definition of done (per iteration)

An iteration is done when:

1. Its planned outputs exist and satisfy their verification method.
2. The checklist in §7.1 passes and the coherence pass (§7.2) was run.
3. `.agent/state.md` reflects the new state; new questions and decisions are
   recorded in their canonical files.
4. The human has received a report (in Italian) covering: status, what was
   understood, evidence, uncertainties, decisions required, proposed next
   step, loop improvements.

### 12.1 Code-level definition of done (per slice / change), from G5

1. Every FR in scope has acceptance criteria. Each criterion has an automated
   test whose name starts with the criterion's ID, e.g. `AC-A-01-1 sends the member…` (decision-12), and the
   test passes.
2. `make check` passes: lint, formatting, type checks, unit and integration
   tests, and `tools/doclint.py` passes. The commit is joined to the gate with
   `&&` (`make check && git commit …`), never `;` or a pipe, so a failing gate stops it. A commit that
   changes only documents and task files (`docs/`, `backlog/`, `.agent/`, this file) is joined to
   `make verify-fast` instead, which runs the documents' checks and every unit, integration and component
   test, until the end-to-end suite is steady (owner, 2026-10-14; task-92).
3. New or changed endpoints are covered by the authorisation-matrix tests.
4. Nothing writes history-bearing state except through the audit writer.
5. No personal data, secrets or real identifiers appear in code,
   fixtures or logs (§9).
6. The affected documentation is updated in the same change, not later:
   - requirements: behaviour that is new or changed gets its FR, NFR or AC even
     when it came from a review note or a defect rather than a slice
     (`docs/requirements/`, then `tools/doclint.py trace`);
   - architecture: the interfaces (endpoints), the data model (tables, statuses),
     the components and containers (modules, services), the deployment
     (settings, machines) the change touched;
   - decisions: a new decision (§11.2) before a new tool,
     service or library is used, and when a decision changes.
   The plan is closed as in §12.2.
7. The change was self-reviewed as another engineer would review it (§6
   REVIEW). Deviations from ADRs are recorded, never silent.

### 12.2 Closing a plan

A plan in `docs/plans/` is closed in the change that finishes its last step:

1. Its `Status:` line says *Done* with the date, the release when it is out, and
   what stays open; its Evidence holds each step's RED and GREEN.
2. The slice's row in `docs/plans/implementation-plan.md` says the same.
3. Its parent task is *Done*; what stays open becomes tasks of its own (§11.1).
4. `.agent/state.md` says what changed and what comes next, without repeating
   the plan.
5. Rules or practices the plan changed are written where they belong: this file,
   `docs/engineering/`, or the ADRs, never only in the plan.

## 13. Prohibited actions

- Modifying anything in the legacy project, or running its tooling in place.
- Copying legacy code or data into this repository.
- Writing production code, scaffolding, or installing dependencies before G4.
- Crossing a gate without explicit human approval.
- Presenting an inference as a fact or a requirement.
- Committing secrets, credentials or real personal data.
- Git commits outside an approved slice or iteration (inside one, commits on the feature branch are allowed).
- `git add -A` / `git add .`: stage by path.
- Assistant attribution in commits: no `Co-Authored-By`, no mention of the assistant. Authorship
  resolves to the person (owner rule).
- The actions in `docs/engineering/workflow.md` §7 without owner approval.
- Committing to, merging into or pushing `main` on the agent's own initiative. `main` changes only by
  merging a feature branch after `make verify` passed on it: the owner merges it, or the agent does
  when the owner asks for that merge in so many words in the session (for example "merge"), and then
  deletes the branch (owner, 2026-10-05).
- Adding, changing or removing a git remote. The repository is local; the only remote is the one the
  human configures, and nothing is pushed anywhere else.
