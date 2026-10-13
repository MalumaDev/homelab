// A git collection for the server's tests (decision-25): its data directory a temporary one, removed when the
// test ends, and its repository read with git itself.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished } from 'vitest'
import { eventually } from './collab.ts'
import { idOf, type team } from './team.ts'

export const git = (dir: string, ...args: readonly string[]): string =>
  execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()

// A temporary directory, removed once the test and its server are done (hooks run last first).
export const temporary = (prefix: string): string => {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  onTestFinished(() => {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  })
  return dir
}

// Every file of a directory, by its path from there.
export const filesOf = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && !join(entry.parentPath, entry.name).includes(join(dir, '.git')),
    )
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(dir.length + 1)
        .replaceAll('\\', '/'),
    )
    .toSorted()

// A shared git collection editors edit, made by an administrator, and its repository.
export const gitCollection = async (
  { as, call }: Pick<Awaited<ReturnType<typeof team>>, 'as' | 'call'>,
  dataDir: string,
) => {
  const collection = idOf(
    await call(as('sub-admin'), 'POST', '/api/collections', {
      name: 'Runbooks',
      kind: 'shared',
      storage: 'git',
      roles: [{ right: 'edit', subject: { kind: 'group', name: 'editors' } }],
    }),
  )
  const repository = join(dataDir, 'repositories', collection)
  const subjects = (): string => git(repository, 'log', '--format=%s')
  // The repository once its last commit says so: commits are git processes run after the answer, slow while
  // the whole suite runs, so they get ten seconds.
  const committed = async (subject: string) => {
    try {
      await eventually(() => subjects().split('\n')[0] === subject, 10_000)
    } catch {
      // What the repository holds instead, for whoever reads the failure.
      const last = subjects().split('\n').slice(0, 3).join(' | ')
      throw new Error(`no commit "${subject}"; the last ones: ${last}`)
    }
  }
  return { collection, repository, committed, subjects }
}
