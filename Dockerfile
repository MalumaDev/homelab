# The container image (decision-8 point 1): Node.js 26 slim, git and an SSH client, a non-root user, all
# data in /data. The base image is pinned by digest, like every dependency (decision-9).
ARG NODE_IMAGE=node:26.10.0-trixie-slim@sha256:930557a230abacbc3f4fd9b8648abf8f4bee1e17cb72195dcdfb2f709bc85b33

FROM ${NODE_IMAGE} AS build
WORKDIR /src
RUN npm install --global pnpm@12.8.0
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/server/package.json packages/server/
COPY packages/client/package.json packages/client/
COPY packages/cli/package.json packages/cli/
COPY packages/contract/package.json packages/contract/
COPY packages/editor-schema/package.json packages/editor-schema/
# The desktop app's package is named in the lockfile; its Electron and packager are installed only where its installers
# are built (desktop-linux).
COPY packages/desktop/package.json packages/desktop/
RUN pnpm install --frozen-lockfile --filter '!@homelab/desktop'
COPY tsconfig.base.json ./
COPY packages packages
RUN pnpm --filter @homelab/client run build && pnpm --filter @homelab/cli run build

# The development identity provider, for the tests of the image only; never the release.
FROM build AS test-identity-provider
CMD ["node", "packages/server/dev/identity-provider.ts"]

# The server's tests on Linux, where it runs: what Windows skips runs here (task-118); never the release.
FROM build AS linux-tests
RUN apt-get update \
  && apt-get install --yes --no-install-recommends git openssh-client ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY vitest.config.ts ./
RUN chown -R node:node /src
USER node
ENTRYPOINT ["pnpm", "exec", "vitest", "run", "--project", "node"]
CMD ["packages/server"]

# The end-to-end tests on Linux WebKit, with the server's Node: Playwright's own image carries an older Node
# (task-118); never the release.
FROM linux-tests AS linux-e2e
USER root
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN pnpm exec playwright install --with-deps webkit && rm -rf /var/lib/apt/lists/*
COPY playwright.config.ts ./
COPY e2e e2e
RUN chown -R node:node /src/e2e
USER node
ENTRYPOINT ["pnpm", "exec", "playwright", "test"]
CMD ["--project", "webkit-desktop", "--project", "webkit-360px"]

# The desktop app's Linux AppImage, built and started under a virtual display with the installed app's test, and
# S12's exit walked in the app (S12 steps 8 and 9, decision-31 point 5); never the release.
# `make desktop-linux` copies the AppImage out.
FROM linux-tests AS desktop-linux
USER root
RUN apt-get update \
  && apt-get install --yes --no-install-recommends xvfb xauth libnss3 libgtk-3-0t64 libgbm1 libasound2t64 \
    libxss1 libxtst6 libatk-bridge2.0-0t64 libdrm2 libsecret-1-0 \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /tmp/.X11-unix && chmod 1777 /tmp/.X11-unix
# Chromium for the exit's web page that must not reach the local server.
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN pnpm exec playwright install --with-deps chromium && rm -rf /var/lib/apt/lists/* \
  && chown -R node:node /ms-playwright
# Installed and built as node, in the /src linux-tests gave it: no second chown of the whole tree.
USER node
COPY --chown=node:node packages/desktop/package.json packages/desktop/
# The whole workspace: a filtered install relinks the others' packages, and Vitest's configuration loads Storybook's.
RUN pnpm install --frozen-lockfile
COPY --chown=node:node packages/desktop packages/desktop
RUN pnpm --filter @homelab/desktop run dist
ENV HOMELAB_INSTALLER=/src/packages/desktop/release/homelab-0.1.0.AppImage APPIMAGE_EXTRACT_AND_RUN=1 \
  HOMELAB_NO_SANDBOX=true
# Xvfb started by hand: xvfb-run, as the container's first process, never hears that the display is ready.
ENV DISPLAY=:99
ENTRYPOINT ["sh", "-c", "Xvfb :99 -screen 0 1280x1024x24 -nolisten tcp & exec pnpm exec vitest run --project node \"$@\"", "--"]
CMD ["packages/desktop/src/installed.test.ts", "packages/desktop/src/exit.test.ts"]

# Production dependencies of the server alone; tests and development tools stay behind.
FROM build AS release-files
RUN rm -rf node_modules packages/*/node_modules \
  && pnpm install --frozen-lockfile --prod --filter @homelab/server... \
  && rm -rf packages/server/src/test packages/server/dev packages/server/measure \
  && find packages -name '*.test.ts' -delete

FROM ${NODE_IMAGE}
RUN apt-get update \
  && apt-get install --yes --no-install-recommends git openssh-client ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir /data /backups && chown node:node /data /backups
WORKDIR /app
COPY --from=release-files /src/package.json ./
COPY --from=release-files /src/node_modules node_modules
COPY --from=release-files /src/packages/server packages/server
COPY --from=release-files /src/packages/contract packages/contract
COPY --from=release-files /src/packages/editor-schema packages/editor-schema
COPY --from=build /src/packages/client/dist client
COPY --from=build /src/packages/cli/dist/homelab.mjs agents/
ENV NODE_ENV=production \
  HOMELAB_DATA_DIR=/data \
  HOMELAB_BACKUP_DIR=/backups \
  HOMELAB_CLIENT_DIR=/app/client \
  HOMELAB_AGENTS_DIR=/app/agents \
  HOMELAB_PORT=8080
USER node
VOLUME /data /backups
EXPOSE 8080
HEALTHCHECK CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health/live').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "packages/server/src/main.ts"]
