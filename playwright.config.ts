// End-to-end tests against the built application: Chromium, Firefox and WebKit, at a desktop size and
// 360 pixels wide (decision-12 point 3, NFR-050).
import { defineConfig, devices } from '@playwright/test'

// `E2E_TARGET=image`: the same tests against the container image behind Caddy (`make e2e-image`).
const image = process.env['E2E_TARGET'] === 'image'

const sizes = [
  { name: 'desktop', viewport: { width: 1280, height: 800 } },
  { name: '360px', viewport: { width: 360, height: 740 } },
] as const

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Six at once: some tests open four browsers, and each document page a WebSocket; twelve, Playwright's
  // default on a 24-thread machine, failed a different test in each run (task-73).
  workers: 6,
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: image ? 'http://localhost:8280' : 'http://localhost:8180',
    trace: 'retain-on-failure',
  },
  projects: (['chromium', 'firefox', 'webkit'] as const).flatMap((browser) =>
    sizes.map((size) => ({
      name: `${browser}-${size.name}`,
      use: {
        ...(browser === 'chromium'
          ? devices['Desktop Chrome']
          : browser === 'firefox'
            ? devices['Desktop Firefox']
            : devices['Desktop Safari']),
        viewport: size.viewport,
        // Every browser at density 1: Desktop Safari's 2 drew four times the pixels, and WebKit on Windows ran an
        // accessibility check past the test's 30 s (task-73); layouts are the same at either density.
        deviceScaleFactor: 1,
      },
    })),
  ),
  ...(image
    ? {}
    : {
        webServer: {
          command: 'node e2e/serve.ts',
          url: 'http://localhost:8180/health/live',
          reuseExistingServer: false,
          timeout: 60_000,
        },
      }),
})
