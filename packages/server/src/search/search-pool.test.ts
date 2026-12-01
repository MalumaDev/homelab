import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { Member } from '../identity/identity.ts'
import { dataDir, database, onCleanup } from '../test/app.ts'
import { searchPool } from './search-pool.ts'

const reader: Member = {
  id: 'reader',
  name: 'Reader',
  email: null,
  isAdmin: false,
  groups: [],
  mustChangePassword: false,
  hasPassword: false,
  language: 'en',
  theme: 'device',
  titles: 'cut',
  density: 'comfortable',
}

// Searches on worker threads (decision-32).
test('a worker that cannot open the database fails its search, and the next search starts another', async () => {
  const dir = dataDir()
  const pool = searchPool(join(dir, 'homelab.db'), 1)
  onCleanup(async () => pool.close())
  // No database yet: the worker opens it read-only and must find it.
  await expect(pool.find(reader, { words: 'servizi' }, 5)).rejects.toThrow()
  await database(dir)
  expect(await pool.find(reader, { words: 'servizi' }, 5)).toEqual([])
})
