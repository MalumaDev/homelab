// Generates the database types from a database built by the migrations, or verifies that the committed
// ones are current (decision-11 point 4). `node src/storage/generate-types.ts [--verify]`
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate, openDatabase } from './database.ts'
import { migrations } from './migrations/index.ts'

const codegen = (): string => {
  const manifest = createRequire(import.meta.url).resolve('kysely-codegen/package.json')
  const parsed: unknown = JSON.parse(readFileSync(manifest, 'utf8'))
  const bin: unknown =
    typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'bin') : undefined
  const path: unknown =
    typeof bin === 'object' && bin !== null ? Reflect.get(bin, 'kysely-codegen') : bin
  if (typeof path !== 'string') throw new Error('kysely-codegen names no executable')
  return join(dirname(manifest), path)
}

export const generateTypes = async (
  outFile: string,
  { verify }: { readonly verify: boolean },
): Promise<boolean> => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-codegen-'))
  try {
    const file = join(dir, 'schema.db')
    const db = openDatabase<unknown>(file)
    await migrate(db, migrations)
    await db.destroy()
    const args = [
      codegen(),
      '--dialect',
      'sqlite',
      '--out-file',
      outFile,
      ...(verify ? ['--verify'] : []),
    ]
    const run = spawnSync(process.execPath, args, {
      env: { ...process.env, DATABASE_URL: file },
      encoding: 'utf8',
    })
    if (run.status !== 0) console.error(run.stdout, run.stderr)
    return run.status === 0
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const verify = process.argv.includes('--verify')
  const target = fileURLToPath(new URL('database-types.ts', import.meta.url))
  const ok = await generateTypes(target, { verify })
  console.log(`database types ${verify ? 'verified' : 'generated'}: ${ok ? 'current' : 'stale'}`)
  process.exitCode = ok ? 0 : 1
}
