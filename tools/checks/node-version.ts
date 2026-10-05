// Fails when a Node.js pin names a major other than the running one (decision-9 point 1).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const at = (value: unknown, ...keys: readonly string[]): string | undefined => {
  let current: unknown = value
  for (const key of keys) {
    current =
      typeof current === 'object' && current !== null ? Reflect.get(current, key) : undefined
  }
  return typeof current === 'string' ? current : undefined
}

const firstMajor = (range: string): number | undefined => {
  const match = /\d+/.exec(range)
  return match ? Number(match[0]) : undefined
}

export const checkNodeVersion = (dir: string, running: string): string[] => {
  const major = firstMajor(running)
  const pkg: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const pins: readonly (readonly [string, string | undefined])[] = [
    ['.nvmrc', readFileSync(join(dir, '.nvmrc'), 'utf8').trim()],
    ['package.json engines.node', at(pkg, 'engines', 'node')],
    ['package.json devEngines.runtime', at(pkg, 'devEngines', 'runtime', 'version')],
  ]
  return pins
    .filter(([, range]) => range === undefined || firstMajor(range) !== major)
    .map(([where, range]) => `${where} pins ${range ?? 'nothing'}, Node ${running} is running`)
}

if (import.meta.main) {
  const problems = checkNodeVersion(process.cwd(), process.versions.node)
  for (const problem of problems) console.error(problem)
  console.log(`node version check: 3 pins checked, ${problems.length} problem(s)`)
  process.exitCode = problems.length > 0 ? 1 : 0
}
