// Each repository rule of decision-13 is shown failing on a deliberate violation (workflow.md §2).
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))
const fixtures = 'tools/checks/fixtures/repository/packages'
const oxlint = fileURLToPath(new URL('../../node_modules/oxlint/bin/oxlint', import.meta.url))

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const rulesBrokenBy = (file: string): string[] => {
  let output: string
  try {
    output = execFileSync(process.execPath, [oxlint, '-f', 'json', `${fixtures}/${file}`], {
      cwd: root,
      encoding: 'utf8',
    })
  } catch (error: unknown) {
    output = String(field(error, 'stdout'))
  }
  const report: unknown = JSON.parse(output)
  const diagnostics = field(report, 'diagnostics')
  return Array.isArray(diagnostics)
    ? diagnostics.map((diagnostic: unknown) => String(field(diagnostic, 'code')))
    : []
}

describe('repository checks', () => {
  test('the client imports nothing from the server, by package or by path', () => {
    const broken = rulesBrokenBy('client/src/imports-server.ts')
    expect(broken.filter((rule) => rule.includes('no-restricted-imports'))).toHaveLength(2)
  })

  test('the contract imports no runtime module and no other package', () => {
    const broken = rulesBrokenBy('contract/src/imports-runtime.ts')
    expect(broken.filter((rule) => rule.includes('no-restricted-imports'))).toHaveLength(2)
  })

  test('product code imports no test-only code', () => {
    expect(rulesBrokenBy('server/src/imports-test-code.ts')).toContain(
      'eslint(no-restricted-imports)',
    )
  })

  test('sql.raw is refused outside migrations and allowed in them', () => {
    expect(rulesBrokenBy('server/src/raw-query.ts')).toContain('eslint(no-restricted-properties)')
    expect(rulesBrokenBy('server/src/migrations/0001-allowed.ts')).not.toContain(
      'eslint(no-restricted-properties)',
    )
  })

  test('interface text in JSX goes through the translation layer', () => {
    expect(rulesBrokenBy('client/src/untranslated.tsx')).toContain('lingui(no-unlocalized-strings)')
  })
})
