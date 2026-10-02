# Single entry point for humans and agents (AGENTS.md §7.1). Every target here runs something that exists.
#   make verify-fast  after each change      (docs)
#   make verify       before closing a step  (everything)
# Where `python3` is not the interpreter (Windows): make PYTHON=python verify
PYTHON ?= python3

.PHONY: help verify-fast verify check docs docs-legacy g2-exit

help: ## List targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

verify-fast: docs ## Fast tier

verify: docs ## Full tier: run before closing a step

check: verify ## Alias of verify

docs: ## Links, IDs, traceability
	$(PYTHON) tools/doclint.py trace --check
	$(PYTHON) tools/doclint.py check

docs-legacy: ## Legacy citations too; needs ../homelab-v2 beside this repository
	$(PYTHON) tools/doclint.py check --legacy

g2-exit: docs ## Closes G2: every scope capability has a requirement (owner, 2026-10-02)
	$(PYTHON) tools/doclint.py trace --check --strict
