import { mkdirSync, mkdtempSync, rmSync, statSync, chmodSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { secureDataDir } from './data-dir.ts'

// The mask as it was, read by setting it once and putting it back.
const before = process.umask(0o022)
process.umask(before)
const dirs: string[] = []
afterEach(() => {
  process.umask(before)
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// File modes are POSIX's: the server runs on Linux (decision-8); Windows keeps only a read-only bit.
test.skipIf(process.platform === 'win32')(
  'AC-NFR-014-2 what the server creates in its data directory only its own user may read or write',
  async () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'homelab-data-')), 'data')
    dirs.push(dir)
    mkdirSync(dir, { mode: 0o755 })
    chmodSync(dir, 0o755)
    expect(await secureDataDir(dir)).toEqual({ tightened: true })
    expect(statSync(dir).mode & 0o777).toBe(0o700)
    writeFileSync(join(dir, 'homelab.db'), '')
    mkdirSync(join(dir, 'repositories'))
    expect(statSync(join(dir, 'homelab.db')).mode & 0o777).toBe(0o600)
    expect(statSync(join(dir, 'repositories')).mode & 0o777).toBe(0o700)
    expect(await secureDataDir(dir)).toEqual({ tightened: false })
  },
)
