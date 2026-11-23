import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { credentialsKey, open, seal } from './sealed.ts'

// Credentials encrypted with the data directory's key (decision-28 point 7).
describe('sealed values', () => {
  test('a value sealed for one row opens for that row only, and the key is made once', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'homelab-key-'))
    const key = await credentialsKey(dir)
    expect(key).toEqual(await credentialsKey(dir))
    const sealed = seal(key, 'row-1', 'secret value')
    expect(sealed).not.toContain('secret value')
    expect(seal(key, 'row-1', 'secret value')).not.toBe(sealed)
    expect(open(key, 'row-1', sealed)).toBe('secret value')
    expect(() => open(key, 'row-2', sealed)).toThrow()
  })
})
