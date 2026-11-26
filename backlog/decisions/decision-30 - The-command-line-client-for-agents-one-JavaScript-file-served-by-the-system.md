---
id: decision-30
title: 'The command-line client for agents: one JavaScript file served by the system'
date: '2026-11-26 11:25'
status: accepted
---
## Context

S8 ([`docs/plans/s8-agents.md`](../../docs/plans/s8-agents.md), step 2, task-107.2) gives agents with a shell a
command-line client beside the MCP server, both thin adapters over one core of agent operations (owner, 2026-11-06 and
2026-11-26, task-107). FR-G-20 asks for one file of the server's own release, a short skill file beside it, the
operations and refusals of FR-G-07 and FR-G-14, and the token only from `HOMELAB_TOKEN` (FR-G-08, FR-G-10, NFR-012,
NFR-051). Choosing how the client is built and shipped is a new tool (AGENTS.md §12.1).

### Findings (2026-11-26)

1. **Why a command-line client at all.** A purpose-built client did more tasks and spent fewer tokens than an agent
   calling an API with `curl` from a skill: 94% against 84% with Claude Code, 1.3 to 1.8 times fewer tokens
   (clawvard.school, benchmark of a Hugging Face client); it also keeps the token out of the agent's context. The MCP
   server stays for every agent, a shell or not (decision-7).
2. **The language.** Opinion in 2026 favours Go for a command-line tool, a single binary with no runtime
   (getbruin.com, news.ycombinator.com), and Rust where speed or a dependency-free install matter (OpenAI's Codex moved
   from TypeScript to Rust for that, mer.vin); TypeScript where Node may be assumed (Claude Code). These are opinions,
   not measurements.
3. **Binaries from TypeScript.** Bun `--compile`, Deno `compile` and Node's single executable applications make one
   binary per platform from the same code: about 60 MB with Bun, 70 MB with Deno, 50 to 146 MB with Node, depending on
   the source (zenn.dev, flaviocopes.com, hirenodejs.com); one per operating system and processor, six to cover
   Windows, macOS and Linux on x64 and ARM.
4. **What serving it from the system costs.** FR-G-20 has the system serve the client, so that it is always of the
   server's release: whatever is served is in the container image (decision-8). One JavaScript file with its
   dependencies bundled is a few hundred kilobytes; six compiled binaries add hundreds of megabytes; Go binaries about
   sixty, with a second language and the contract written again.
5. **Node on the agent's machine.** A JavaScript file needs Node.js. Node 22 is the oldest release line still
   maintained, until 30 April 2027 (nodejs.org release schedule); `fetch` and `node:util`'s `parseArgs` are stable in
   it, so the client needs no other package at run time. Claude Code installs without Node, so Node is likely but not
   certain: an agent without it uses the MCP server, with the same operations (FR-G-08).
6. **Building the file.** The workspace already holds rolldown (through Vite 8, decision-6) and esbuild; either bundles
   a TypeScript entry and its imports, the contract's Zod schemas included, into one ES module.
7. **decision-7 checked again** (the plan asked for it). The SDK `@modelcontextprotocol/server` is at 2.4.0
   (2026-10-23; 2.1.0 to 2.3.1 since decision-7's 2.0.0): the 2026-07-28 revision is still the current one, with no
   date for the next (blog.modelcontextprotocol.io, roadmap of 2026-08-22); 2.3.0 added an optional expected resource
   to bearer authentication, 2.4.0 rejects a header annotation on number parameters and adds skills over MCP
   (SEP-2640, experimental). Nothing changes what decision-7 decided; S8 pins the release then current, seven days old
   (decision-9).

### Options

| Option | For | Against |
|---|---|---|
| **One JavaScript file (an ES module) bundled from the TypeScript workspace, served by the system** | Reuses the contract's schemas and words, so the client and the MCP server refuse alike (FR-G-14); one file for every platform, a few hundred kilobytes in the image; the same language, tests and gate | Needs Node.js 22 or later on the agent's machine |
| Binaries compiled from the same TypeScript (Bun, Deno or Node) | No Node needed | Six files of 50 to 150 MB each in the image, or a release channel outside the system that FR-G-20 does not want; signing per platform |
| A client in Go or Rust | A small binary, no runtime | A second language; the contract and its refusals written again and kept in step; six binaries still |
| No client, a skill teaching `curl` over the OpenAPI document (FR-G-21) | Nothing to build | More tokens and fewer tasks done (finding 1); the token in the agent's context |

## Decision

Accepted by the owner on 2026-11-26:

1. The command-line client is **one ES module, `homelab.mjs`**, bundled from a TypeScript entry in the workspace with
   the bundler the workspace already holds (rolldown through Vite), the contract's Zod schemas included; no package
   at run time but Node's own.
2. It runs on **Node.js 22 or later**, with `fetch` and `parseArgs`; the oldest supported line moves with Node's
   schedule (22 until April 2027, then 24).
3. The system **serves it and its skill file** at `/agents/homelab.mjs` and `/agents/SKILL.md`, both built at the
   release's build and in the image; the skill file names the server's address. Nothing is published to npm or
   elsewhere.
4. Each call sends the client's release; a client of another release than the server's is refused, saying to download
   it again from the system (AC-G-20-2), as the web client is (NFR-044).
5. The token comes only from `HOMELAB_TOKEN` (FR-G-20); the client never prints it, writes it, or puts it in an error.
6. Output is short text by default, the markdown an operation returns and one line per refusal, with `--json` for
   scripts; its words are the core's, as the MCP server's are.

## Consequences

- One more build output, checked by the gate like the rest; its tests run it against a test server.
- An agent without Node uses the MCP server (decision-7).
- If a client without Node is needed later, binaries are compiled from the same code with Bun (finding 3) and offered
  as release files outside the image: a new decision then.
- decision-7 stands; no successor.

Sources (2026-11-26): clawvard.school/blog/designing-tools-for-ai-agents; getbruin.com/blog/go-is-the-best-language-for-agents;
news.ycombinator.com/item?id=47222270; mer.vin/2025/12/ai-cli-tools-comparison-why-openai-switched-to-rust-while-claude-code-stays-with-typescript;
zenn.dev/dyoshikawa/articles/deno-to-bun-single-binary; flaviocopes.com/javascript-single-executable;
hirenodejs.com/blog/nodejs-single-executable-applications-2026; nodejs.org/en/about/previous-releases;
npmjs.com/package/@modelcontextprotocol/server (versions and dates); github.com/modelcontextprotocol/typescript-sdk/releases;
blog.modelcontextprotocol.io/posts/mcp-roadmap.
