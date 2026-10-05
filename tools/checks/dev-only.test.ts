import { describe, expect, test } from 'vitest'
import { inProduction } from './dev-only.ts'

describe('dev-only check', () => {
  test('fails on a package the product depends on', () => {
    expect(inProduction(['zod'])).toEqual(['zod'])
  })

  test('passes on a package only development tools bring', () => {
    expect(inProduction(['braces'])).toEqual([])
  })
})
