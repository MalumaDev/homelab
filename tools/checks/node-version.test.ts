import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { checkNodeVersion } from './node-version.ts'

const root = fileURLToPath(new URL('../..', import.meta.url))
const otherMajor = fileURLToPath(new URL('fixtures/node-other-major', import.meta.url))

describe('node version check', () => {
  test('passes when every pin names the running major', () => {
    expect(checkNodeVersion(root, '26.10.0')).toEqual([])
  })

  test('fails on a project that pins another major, naming each pin', () => {
    const problems = checkNodeVersion(otherMajor, '26.10.0')
    expect(problems).toHaveLength(3)
    expect(problems.join('\n')).toMatch(/\.nvmrc/)
    expect(problems.join('\n')).toMatch(/engines\.node/)
    expect(problems.join('\n')).toMatch(/devEngines\.runtime/)
  })
})
