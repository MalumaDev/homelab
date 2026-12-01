# Single entry point for humans and agents (AGENTS.md §7.1). Every target here runs something that exists.
#   make verify-fast  after each change      (docs, code)
#   make verify       before closing a step  (everything)
# Code checks run through pnpm, which uses the project's Node 26 (decision-9, decision-16).
# Where `python3` is not the interpreter (Windows): make PYTHON=python verify
PYTHON ?= python3

.PHONY: help verify-fast verify check docs code deps build e2e e2e-image linux-tests measure measure-at release docs-legacy g2-exit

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

measure: ## NFR-001 to NFR-004, ten minutes each: the image with 1 CPU and 1 GB at the reference load, 4 CPUs and 4 GB at five times it, the load from outside; needs Docker
	docker build --target linux-tests --tag homelab-linux-tests .
	docker build --tag homelab-measure .
	$(MAKE) measure-at SCALE=1 CPUS=1 MEMORY=1g; one=$$?; $(MAKE) measure-at SCALE=5 CPUS=4 MEMORY=4g; five=$$?; exit $$((one + five))

# One measure: the data seeded into a fresh volume, the image started on it with set resources, the load run here.
# The real-time tickets' limit per address lifted: every simulated person comes from this one address (task-130).
MEASURE_SECONDS ?= 600
measure-at:
	docker container rm --force homelab-measure-server >/dev/null 2>&1; docker volume rm --force homelab-measure >/dev/null
	docker run --rm --user root --volume homelab-measure:/data --entrypoint sh homelab-linux-tests -c \
	  "node packages/server/measure/seed.ts /data $(SCALE) $$(( $(SCALE) * (5 + ($(MEASURE_SECONDS) + 59) / 60) )) && chown -R node:node /data"
	docker run --detach --name homelab-measure-server --cpus $(CPUS) --memory $(MEMORY) --volume homelab-measure:/data \
	  --publish 127.0.0.1:8380:8080 --env NODE_ENV=production --env HOMELAB_PUBLIC_URL=http://127.0.0.1:8380 \
	  --env HOMELAB_LOCAL_ACCOUNTS=true --env HOMELAB_ADMIN_GROUP=administrators --env HOMELAB_COLLAB_RATE=1000000 --env HOMELAB_SEARCH_WORKERS=$(CPUS) \
	  homelab-measure >/dev/null
	until curl --silent --fail http://127.0.0.1:8380/health/live >/dev/null; do sleep 1; done
	pnpm exec node packages/server/measure/load.ts http://127.0.0.1:8380 $(SCALE) $(MEASURE_SECONDS); status=$$?; \
	  docker stats --no-stream --format 'server: {{.CPUPerc}} CPU, {{.MemUsage}}' homelab-measure-server; \
	  docker container rm --force homelab-measure-server >/dev/null; docker volume rm homelab-measure >/dev/null; exit $$status

# The release (S10 step 4): the image tagged with the version, and release/<version> holding what the Releases page
# carries: the desktop installers, the deployment files with the image named, the notes and every file's SHA-256.
# Nothing is published: the owner publishes the folder, and pushes the image named IMAGE (the registry's path).
VERSION := $(shell node -p "require('./packages/server/package.json').version")
IMAGE ?= homelab
RELEASE := release/$(VERSION)
DEPLOY := homelab-$(VERSION)-deploy
release: desktop desktop-linux ## The release in release/<version> and the image IMAGE:<version>; nothing published
	docker build --tag $(IMAGE):$(VERSION) .
	rm -rf $(RELEASE)
	mkdir -p $(RELEASE)/$(DEPLOY)
	cp "packages/desktop/release/homelab Setup $(VERSION).exe" packages/desktop/release/homelab-$(VERSION).AppImage $(RELEASE)/
	cp deploy/README.md deploy/Caddyfile deploy/homelab.env.example $(RELEASE)/$(DEPLOY)/
	sed 's|^    build: \.\.$$|    image: $(IMAGE):$(VERSION)|' deploy/compose.yaml > $(RELEASE)/$(DEPLOY)/compose.yaml
	grep -q 'image: $(IMAGE):$(VERSION)' $(RELEASE)/$(DEPLOY)/compose.yaml
	# The same bytes from the same commit: names sorted, times and owners fixed, no gzip timestamp.
	cd $(RELEASE) && tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner -cf - $(DEPLOY) | gzip -n > $(DEPLOY).tar.gz
	rm -rf $(RELEASE)/$(DEPLOY)
	cp docs/releases/$(VERSION).md $(RELEASE)/RELEASE-NOTES.md
	cd $(RELEASE) && sha256sum -- *.exe *.AppImage *.tar.gz RELEASE-NOTES.md > SHA256SUMS
	docker image inspect --format '$(IMAGE):$(VERSION) {{.Id}}' $(IMAGE):$(VERSION)
	cat $(RELEASE)/SHA256SUMS

desktop: build ## The desktop app's Windows installer in packages/desktop/release, installed, started and removed (decision-31)
	pnpm --filter @homelab/desktop run dist
	HOMELAB_INSTALLER="$$(ls packages/desktop/release/*Setup*.exe)" pnpm exec vitest run --project node packages/desktop/src/installed.test.ts

desktop-linux: ## The desktop app's Linux AppImage, built and started in a container; copied to packages/desktop/release; needs Docker
	docker build --target desktop-linux --tag homelab-desktop-linux .
	docker run --rm homelab-desktop-linux
	mkdir -p packages/desktop/release
	# Copied by `docker cp` from a stopped container: Git Bash on Windows rewrites a bare /src/... argument.
	docker create --name homelab-desktop-linux-copy homelab-desktop-linux > /dev/null
	docker cp homelab-desktop-linux-copy:/src/packages/desktop/release/homelab-0.1.0.AppImage packages/desktop/release/; status=$$?; docker container rm homelab-desktop-linux-copy > /dev/null; exit $$status

docs-legacy: ## Legacy citations too; needs ../homelab-v2 beside this repository
	$(PYTHON) tools/doclint.py check --legacy

g2-exit: docs ## Closes G2: every scope capability has a requirement (owner, 2026-10-02)
	$(PYTHON) tools/doclint.py trace --check --strict
