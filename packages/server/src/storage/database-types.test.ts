import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test } from 'vitest'
import { generateTypes } from './generate-types.ts'

const committed = fileURLToPath(new URL('database-types.ts', import.meta.url))
const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const copy = (content?: string): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-types-'))
  dirs.push(dir)
  const file = join(dir, 'database-types.ts')
  if (content === undefined) copyFileSync(committed, file)
  else writeFileSync(file, content)
  return file
}

test('the committed database types match the migrations', async () => {
  expect(await generateTypes(copy(), { verify: true })).toBe(true)
}, 30_000)

test('stale database types fail the check', async () => {
  expect(
    await generateTypes(copy('export interface DB { gone: { id: string } }\n'), { verify: true }),
  ).toBe(false)
}, 30_000)
