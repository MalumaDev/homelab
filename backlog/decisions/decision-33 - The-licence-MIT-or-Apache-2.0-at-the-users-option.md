---
id: decision-33
title: 'The licence: MIT or Apache-2.0, at the user''s option'
date: '2026-12-02 08:17'
status: accepted
---
## Context

The repository is to be published on GitHub before the first release (task-137). Without a licence, published code
may be read but not used, changed or redistributed by anyone. The dependencies are under permissive licences
(MIT, ISC, BSD, Apache-2.0); the bundled Snowball stemmers are BSD and Twemoji's graphics CC-BY 4.0, both kept with
their own notices (README.md, *Third-party material*).

## Decision

homelab is dual-licensed under MIT or Apache-2.0, at the user's option, the common pairing in the Rust ecosystem:
MIT for its brevity and reach, Apache-2.0 for its explicit patent grant. `LICENSE-MIT` and `LICENSE-APACHE` at the
root, the official Apache-2.0 text from apache.org; every `package.json` says `"license": "MIT OR Apache-2.0"`;
README.md says so, and that contributions are licensed the same way. Accepted by the owner on 2026-12-02.

## Consequences

- Anyone may use, change and redistribute homelab, also in closed products, keeping the notices.
- A contribution comes under both licences unless its author says otherwise; no contributor agreement.
- The copyright line names the project's public author, MalumaDev, as the commits do.

