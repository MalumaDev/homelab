import { expect, test } from 'vitest'
import { providerAddress, returnPath } from './sign-in-data.ts'

test('once signed in, a page of this site only; anywhere else leads home (FR-A-01)', () => {
  const origin = 'https://kb.example.test'
  expect(returnPath('?returnTo=%2Fcollections%3Fx%3D1', origin)).toBe('/collections?x=1')
  for (const elsewhere of [
    '',
    '?returnTo=https://evil.example.test/',
    '?returnTo=//evil.example.test',
    '?returnTo=/%5Cevil',
  ])
    expect(returnPath(elsewhere, origin)).toBe('/')
  expect(providerAddress(true, '/x')).toBe('/auth/login?prompt=login')
  expect(providerAddress(false, '/x')).toBe('/auth/login?returnTo=%2Fx')
})
