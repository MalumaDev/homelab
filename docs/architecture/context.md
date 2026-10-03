# Context

Status: Approved by the owner (G3), 2026-10-03. Task: task-37.

The system and what surrounds it. Roles: [stakeholders.md](../requirements/stakeholders.md).

```mermaid
flowchart LR
  member["Member<br/>(reader, editor, administrator)"]
  viewer["External viewer<br/>(share link)"]
  agent["AI agent<br/>(MCP client, member's token)"]
  operator["Operator"]

  subgraph team["Team's infrastructure"]
    proxy["Reverse proxy<br/>(team's own, e.g. NetBird; or bundled Caddy)"]
    sys["homelab<br/>knowledge base"]
  end

  idp["OIDC identity provider<br/>(any standard one)"]
  git["External git hosts<br/>(bound repositories)"]

  member -->|"HTTPS, WebSocket"| proxy
  viewer -->|"HTTPS"| proxy
  agent -->|"HTTPS: MCP Streamable HTTP"| proxy
  proxy --> sys
  sys -->|"OIDC: discovery, code flow + PKCE"| idp
  member -.->|"signs in at"| idp
  sys -->|"push, fetch (HTTPS or SSH)"| git
  git -->|"webhook with binding secret"| proxy
  operator -->|"configuration, backups, upgrades"| sys
```

| Neighbour | What crosses the boundary | Rests on |
|---|---|---|
| Member's browser | The web client, the API, real-time editing; works offline for the offline set | FR-A to FR-G, decision-2, decision-6 |
| External viewer | One shared document, read-only, no sign-in | FR-A-16 |
| AI agent | MCP tools within its member's permissions, by bearer token | FR-G-07 to FR-G-10, FR-G-14, decision-7 |
| Identity provider | Sign-in, identity and groups at every sign-in; nothing else | CON-006, FR-A-01 to FR-A-03, decision-5 |
| External git hosts | Commits pushed per version; changes pulled on webhook or request | FR-G-01 to FR-G-06, decision-3 |
| Reverse proxy | TLS, forwarded headers from trusted addresses, WebSockets, unbuffered events | NFR-010, decision-8 |
| Operator | Settings, the data directory, backups, upgrades, health | NFR-031, NFR-032, NFR-040 to NFR-043, decision-8 |

Not in the picture by design: no AI model inside the system (CON-004, decision-4), no database
server (decision-3), no second tenant (ASM-002).
