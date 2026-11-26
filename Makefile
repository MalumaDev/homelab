# Single entry point for humans and agents (AGENTS.md §7.1). Every target here runs something that exists.
#   make verify-fast  after each change      (docs, code)
#   make verify       before closing a step  (everything)
# Code checks run through pnpm, which uses the project's Node 26 (decision-9, decision-16).
# Where `python3` is not the interpreter (Windows): make PYTHON=python verify
PYTHON ?= python3

.PHONY: help verify-fast verify check docs code deps build e2e e2e-image linux-tests docs-legacy g2-exit

help: ## List targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

verify-fast: docs code ## Fast tier

verify: docs deps code build e2e ## Full tier: run before closing a step

check: verify ## Alias of verify

docs: ## Links, IDs, traceability
	$(PYTHON) -m unittest tools/test_doclint.py
	$(PYTHON) tools/doclint.py trace --check
	$(PYTHON) tools/doclint.py check

deps: ## The lockfile installs as committed; no known high or critical vulnerability (decision-9)
	pnpm install --frozen-lockfile
	pnpm audit --audit-level high
	pnpm run check:dev-only

code: ## Node pins, type check, lint, format, tests; each fails when it finds nothing to check
	pnpm run check:node
	pnpm run typecheck
	pnpm run lint
	pnpm run format:check
	pnpm --filter @homelab/client run i18n:check
	# One project at a time, the server's first: run together, the first story's cold start passed its 15 s
	# under the load (S3a step 7, evidence 7c; again with the two browser projects together, step 8).
	pnpm run test

build: ## The client and the command-line client build, every translation present (NFR-021)
	pnpm --filter @homelab/client run build
	pnpm --filter @homelab/cli run build

e2e: build ## End-to-end on Chromium, Firefox and WebKit, desktop and 360 px, with axe (decision-12)
	pnpm exec playwright test

e2e-image: ## The end-to-end tests against the container image behind Caddy; needs Docker (decision-8)
	docker compose -f e2e/image/compose.yaml up --detach --build --wait
	E2E_TARGET=image pnpm exec playwright test; status=$$?; 	docker compose -f e2e/image/compose.yaml down --volumes; exit $$status

linux-tests: ## The server's tests on Linux in the image's Node, what Windows skips included (task-118); needs Docker
	docker build --target linux-tests --tag homelab-linux-tests .
	docker run --rm homelab-linux-tests

docs-legacy: ## Legacy citations too; needs ../homelab-v2 beside this repository
	$(PYTHON) tools/doclint.py check --legacy

g2-exit: docs ## Closes G2: every scope capability has a requirement (owner, 2026-10-02)
	$(PYTHON) tools/doclint.py trace --check --strict
