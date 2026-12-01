// A data directory rebuilt from a backup (NFR-031, decision-8 point 5) on a clean server: every file checked against
// the manifest's SHA-256 first, nothing written when one differs or is missing; then the database, each repository
// cloned from its bundle with no remote left behind, and every other file in its place. A directory that already
// holds a database is refused: a restore never mixes into a workspace.
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { copyFile, cp, mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'

// Git with its arguments as given, no shell.
const run = async (args: readonly string[]): Promise<void> =>
  new Promise((resolve, reject) => {
    execFile('git', args, (error) => {
      if (error === null) resolve()
      else reject(new Error('git failed restoring a repository', { cause: error.code }))
    })
  })

const manifest = z.object({
  format: z.literal(1),
  release: z.string(),
  createdAt: z.string(),
  repositories: z.array(z.string()),
  files: z.array(z.object({ path: z.string(), bytes: z.number(), sha256: z.string() })),
})

export class RestoreRefused extends Error {}

const sha256 = async (file: string): Promise<string> => {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

// The backup in `from` restored into the data directory `into`; the release that made it.
export const restoreBackup = async (from: string, into: string): Promise<string> => {
  if (existsSync(join(into, 'homelab.db')))
    throw new RestoreRefused(
      `${into} already holds a database: restore into an empty data directory`,
    )
  const read = manifest.safeParse(
    JSON.parse(await readFile(join(from, 'manifest.json'), 'utf8').catch(() => 'null')),
  )
  if (!read.success)
    throw new RestoreRefused(`${from} is not a backup: its manifest is missing or not valid`)
  for (const file of read.data.files) {
    const path = join(from, file.path)
    if (!existsSync(path) || (await sha256(path)) !== file.sha256)
      throw new RestoreRefused(
        `${file.path} is missing or changed since the backup: nothing was restored`,
      )
  }
  await mkdir(into, { recursive: true })
  if (existsSync(join(from, 'files'))) await cp(join(from, 'files'), into, { recursive: true })
  for (const name of read.data.repositories) {
    const dir = join(into, 'repositories', name)
    await run(['clone', '--quiet', join(from, 'repositories', `${name}.bundle`), dir])
    await run(['-C', dir, 'remote', 'remove', 'origin'])
  }
  // The database last: a data directory holds one only once everything else is in place.
  await copyFile(join(from, 'homelab.db'), join(into, 'homelab.db'))
  return read.data.release
}
