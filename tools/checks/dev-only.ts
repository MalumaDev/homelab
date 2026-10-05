// Fails when a package excused in `audit.ignore` reaches the product's dependencies: the excuse
// holds only for development tools (pnpm-workspace.yaml, owner 2026-10-05).
import { execFileSync } from 'node:child_process'

export const inProduction = (packages: readonly string[]): string[] =>
  packages.filter((name) => {
    const found: unknown = JSON.parse(
      // pnpm names its own executable to the scripts it runs; no shell is needed.
      execFileSync(
        process.env['npm_execpath'] ?? 'pnpm',
        ['why', name, '--prod', '--recursive', '--json'],
        {
          encoding: 'utf8',
        },
      ),
    )
    return Array.isArray(found) && found.length > 0
  })

if (import.meta.main) {
  const names = process.argv.slice(2)
  const found = inProduction(names)
  for (const name of found) console.error(`${name} is in the production dependencies`)
  console.log(`dev-only check: ${names.length} package(s) checked, ${found.length} problem(s)`)
  process.exitCode = names.length === 0 || found.length > 0 ? 1 : 0
}
