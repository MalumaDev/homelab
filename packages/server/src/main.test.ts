import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

test('the server refuses to start on an incomplete configuration, saying what is missing', () => {
  const main = fileURLToPath(new URL('main.ts', import.meta.url))
  const run = spawnSync(process.execPath, [main], { env: {}, encoding: 'utf8', timeout: 10_000 })
  expect(run.status).toBe(1)
  expect(run.stderr).toMatch(/HOMELAB_LOCAL_ACCOUNTS/)
  expect(run.stderr).toMatch(/HOMELAB_PUBLIC_URL/)
})
