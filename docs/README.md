# Documents

Map of the repository's documents (AGENTS.md §10). Tasks and decisions are in `backlog/`
(AGENTS.md §11.1, §11.2).

The repository's [README](../README.md) says what homelab is and how to get and use the desktop app.

## Discovery (G0)

| Document | Holds |
|---|---|
| [original-intent.md](discovery/original-intent.md) | What the legacy project was built to do; superseded as the statement of purpose by `requirements/vision.md` |
| [legacy-decisions.md](discovery/legacy-decisions.md) | `LD-###`: the legacy technical decisions |
| [known-problems.md](discovery/known-problems.md) | `KP-###`: legacy problems not to repeat |
| [domain-model.md](discovery/domain-model.md) | The legacy project's terms and relations; the glossary is now `requirements/glossary.md` |
| [open-questions.md](discovery/open-questions.md) | `OQ-001` to `OQ-012`, frozen record of G0 and G1 |

## Requirements (G1, G2)

| Document | Holds |
|---|---|
| [vision.md](requirements/vision.md) | The problem, the product, principles; the statement of purpose |
| [scope.md](requirements/scope.md) | Capabilities A1 to G5, by area |
| [stakeholders.md](requirements/stakeholders.md) | Roles and what they need |
| [out-of-scope.md](requirements/out-of-scope.md) | What the system does not do |
| [constraints.md](requirements/constraints.md) | `CON-###`: the owner's constraints |
| [assumptions.md](requirements/assumptions.md) | `ASM-###`: assumptions and their status |
| [open-questions.md](requirements/open-questions.md) | `OQ-###`: the canonical list since G2 |
| [functional-requirements.md](requirements/functional-requirements.md) | `FR-<area>-##`, by scope area |
| [non-functional-requirements.md](requirements/non-functional-requirements.md) | `NFR-###`: performance, security, accessibility, data safety, operation |
| [glossary.md](requirements/glossary.md) | The new system's terms (replaces `discovery/domain-model.md` as glossary) |
| [use-cases.md](requirements/use-cases.md) | `UC-###`: how the requirements are used together |
| [acceptance-criteria.md](requirements/acceptance-criteria.md) | `AC-…`: one test each at G5 |
| [traceability.md](requirements/traceability.md) | Generated: capability → requirement → use case → criterion |

## Architecture (G3)

[architecture/README.md](architecture/README.md): context, containers, components, data model,
interfaces, deployment and cross-cutting concerns, from the decisions in `backlog/decisions/`.

## Plans (G4)

[plans/implementation-plan.md](plans/implementation-plan.md): the slices S1 to S10, their
requirements and their order.

## Releases

[releases/](releases/0.1.0.md): each release's notes, copied into its folder for the Releases page by `make release`;
[releases/checklist.md](releases/checklist.md): the release checklist, G7's exit artifact.

[../deploy/README.md](../deploy/README.md): the deployment guide, from nothing to running, backed up, restored and
upgraded; shipped in each release's deployment archive.

## Product record

[../PRODUCT.md](../PRODUCT.md): the summary of users, purpose, positioning and principles that design work
reads first; it links the requirements above and never replaces them.

[../DESIGN.md](../DESIGN.md): the visual system as the client implements it, described for design work;
decision-17 and the client's `tokens.css` win where it disagrees with them. Its sidecar
`.impeccable/design.json` adds dark values, tonal ramps and component snippets.

## Engineering

[engineering/README.md](engineering/README.md): guides, added when a phase needs them.

## Design (D)

[design/](design/): the visual direction and the mockups of the key screens, agreed with the owner in the
design iteration ([plans/d-design-iteration.md](plans/d-design-iteration.md)); plain HTML, CSS and
JavaScript files over one `tokens.css`, opened in a browser: `direction.html` (the visual direction) and
`shell.html` (the clickable prototype, one stylesheet per step; its scripts stay inline, so the code checks
never lint a mockup).
