// The git store (components.md rule 3; decision-3, decision-25): one repository per git collection under the
// data directory, written only through commits made here. Git is called with `execFile`, never a shell or a
// wrapper, every argument a constant or a checked path; no system or global configuration, no hook and no
// transport is ever used, whatever a repository holds. One writer at a time per repository.
import { execFile } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Git run with its arguments as given, no shell; its output, or the failure.
const run = async (
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile('git', args, { env, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error === null) resolve(stdout.trim())
      // Git's own words, never its arguments, which may hold what members wrote (or, from S9, a credential).
      else
        reject(
          new Error(`git failed: ${stderr.trim().split('\n')[0] ?? ''}`, { cause: error.code }),
        )
    })
  })

export interface Person {
  readonly name: string
  readonly email: string
}

export interface Change {
  // Files written, by their path in the repository, and files removed.
  readonly writes: readonly (readonly [string, string | Uint8Array])[]
  readonly removes: readonly string[]
  // The first is the author, the others co-authors (FR-D-01).
  readonly authors: readonly Person[]
  readonly message: string
}

// A file a commit changed since another: added, modified, deleted, or renamed from `from`.
export interface Changed {
  readonly status: 'A' | 'M' | 'D' | 'R'
  readonly path: string
  readonly from?: string
}

export interface Repository {
  readonly dir: string
  readonly head: () => Promise<string>
  // The commit made, or nothing when the change changed nothing.
  readonly commit: (change: Change) => Promise<string | undefined>
  // Whatever the working tree holds that no commit does, anywhere in it, committed by `author` (decision-25
  // point 9); nothing when it holds nothing.
  readonly commitWorkingTree: (author: Person, message: string) => Promise<string | undefined>
  // The files under `docs/` changed between two commits.
  readonly changedSince: (from: string, to: string) => Promise<readonly Changed[]>
  // A commit's first parent.
  readonly parentOf: (commit: string) => Promise<string>
  // A file as a commit holds it, or nothing where it has none.
  readonly fileAt: (commit: string, path: string) => Promise<string | undefined>
  // Who made a commit, as `Name <address>`.
  readonly authorOf: (commit: string) => Promise<string>
}

// Git 2.47.3 or later: CVE-2025-48384 is fixed from there (decision-25 point 1).
export const gitIsRecentEnough = (version: string): boolean => {
  const found = /(\d+)\.(\d+)\.(\d+)/.exec(version)
  if (found === null) return false
  const [major = 0, minor = 0, patch = 0] = found.slice(1).map(Number)
  return major > 2 || (major === 2 && (minor > 47 || (minor === 47 && patch >= 3)))
}

// A path inside the repository's working tree: relative, no `..`, never into git's own folder.
const checked = (path: string): string => {
  const segments = path.split('/')
  if (
    path.includes('\\') ||
    /^[a-z]:/i.test(path) ||
    segments.some((segment) => segment === '' || segment === '.' || segment === '..') ||
    segments.some((segment) => segment.toLowerCase() === '.git')
  )
    throw new Error(`refused path ${JSON.stringify(path)}`)
  return path
}

// A commit's name as git writes it, so that nothing else is ever passed where a commit goes.
const commitId = (commit: string): string => {
  if (!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(commit)) throw new Error('refused commit')
  return commit
}

// A name or an address as one line of a commit, with nothing that would end it or the address.
const line = (value: string): string => value.replaceAll(/[\r\n<>]/g, ' ').trim()
const named = (person: Person): string => `${line(person.name)} <${line(person.email)}>`

// The git on this host, checked at start (decision-25 point 1).
export const gitVersion = async (): Promise<string> => run(['--version'], process.env)

export type GitStore = ReturnType<typeof gitStore>

export const gitStore = ({
  root,
  committer,
}: {
  readonly root: string
  readonly committer: Person
}) => {
  // An empty global configuration and an empty hooks folder, so that neither the host's git nor a repository
  // brings anything in; made at the first call, so a server with no git collection writes nothing.
  let isolation: Promise<{ config: string; hooks: string }> | undefined
  const isolated = async () => {
    isolation ??= (async () => {
      const dir = join(root, '.git-isolation')
      await mkdir(join(dir, 'hooks'), { recursive: true })
      await writeFile(join(dir, 'config'), '')
      return { config: join(dir, 'config'), hooks: join(dir, 'hooks') }
    })()
    return isolation
  }

  const git = async (dir: string, args: readonly string[]): Promise<string> => {
    const { config, hooks } = await isolated()
    return run(
      [
        '-c',
        `core.hooksPath=${hooks}`,
        '-c',
        'core.fsmonitor=false',
        '-c',
        'protocol.allow=never',
        '-C',
        dir,
        ...args,
      ],
      {
        ...process.env,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: config,
        GIT_TERMINAL_PROMPT: '0',
        GIT_COMMITTER_NAME: line(committer.name),
        GIT_COMMITTER_EMAIL: line(committer.email),
      },
    )
  }

  // ponytail: one queue per repository in this process; a lock in the database when NFR-004 needs a second one.
  const queues = new Map<string, Promise<unknown>>()
  const queued = async <T>(dir: string, work: () => Promise<T>): Promise<T> => {
    const before = queues.get(dir) ?? Promise.resolve()
    const next = before.then(work, work)
    queues.set(
      dir,
      next.catch(() => undefined),
    )
    return next
  }

  // A commit made, named from what `git commit` says it made: `HEAD` read afterwards may already be a commit
  // made outside meanwhile.
  const commitNamed = async (dir: string, args: readonly string[]): Promise<string> => {
    const said = await git(dir, ['commit', ...args])
    const short = /^\[[^\]]* ([0-9a-f]{7,})\]/.exec(said)?.[1]
    if (short === undefined) throw new Error('git did not name its commit')
    return git(dir, ['rev-parse', '--verify', `${short}^{commit}`])
  }

  // Staged changes committed by `author`; nothing when none is staged.
  const commitStaged = async (
    dir: string,
    author: Person,
    message: string,
  ): Promise<string | undefined> => {
    const staged = await git(dir, ['diff', '--cached', '--name-only'])
    if (staged === '') return undefined
    const person = line(author.email) === '' ? { ...author, email: committer.email } : author
    return commitNamed(dir, [`--author=${named(person)}`, '--message', message])
  }

  const repository = (dir: string): Repository => ({
    dir,
    head: async () => git(dir, ['rev-parse', 'HEAD']),
    commitWorkingTree: async (author, message) =>
      queued(dir, async () => {
        await git(dir, ['add', '--all'])
        return commitStaged(dir, author, message)
      }),
    parentOf: async (commit) => git(dir, ['rev-parse', '--verify', `${commitId(commit)}^`]),
    changedSince: async (from, to) => {
      const out = await git(dir, [
        'diff',
        '--name-status',
        '-z',
        '--find-renames',
        commitId(from),
        commitId(to),
        '--',
        'docs',
      ])
      const parts = out.split('\0').filter((part) => part !== '')
      const found: Changed[] = []
      for (let at = 0; at < parts.length;) {
        const status = (parts[at] ?? '').charAt(0)
        if (status === 'R') {
          found.push({ status, from: parts[at + 1] ?? '', path: parts[at + 2] ?? '' })
          at += 3
        } else {
          if (status === 'A' || status === 'M' || status === 'D')
            found.push({ status, path: parts[at + 1] ?? '' })
          at += 2
        }
      }
      return found
    },
    fileAt: async (commit, path) => {
      try {
        return await git(dir, ['show', `${commitId(commit)}:${checked(path)}`])
      } catch {
        return undefined
      }
    },
    authorOf: async (commit) => git(dir, ['log', '-1', '--format=%an <%ae>', commitId(commit)]),
    commit: async (change) =>
      queued(dir, async () => {
        const paths = [...change.writes.map(([path]) => path), ...change.removes].map(checked)
        for (const [path, content] of change.writes) {
          await mkdir(dirname(join(dir, path)), { recursive: true })
          await writeFile(join(dir, path), content)
        }
        for (const path of change.removes) await rm(join(dir, path), { force: true })
        await git(dir, ['add', '--all', '--', ...paths])
        // A member with no address is named with the committer's (decision-25 point 4).
        const [author, ...others] = change.authors.map((person) =>
          line(person.email) === '' ? { ...person, email: committer.email } : person,
        )
        if (author === undefined) throw new Error('a commit has an author')
        const trailers = others.map((person) => `Co-authored-by: ${named(person)}`)
        const message =
          trailers.length === 0 ? change.message : `${change.message}\n\n${trailers.join('\n')}`
        return commitStaged(dir, author, message)
      }),
  })

  return {
    // The collection's repository, made with its first commit by the system (decision-25 point 2).
    create: async (collectionId: string): Promise<Repository> => {
      const dir = join(root, checked(collectionId))
      await mkdir(dir, { recursive: true })
      await queued(dir, async () => {
        await git(dir, ['init', '--quiet', '--initial-branch=main'])
        await git(dir, [
          'commit',
          '--quiet',
          '--allow-empty',
          `--author=${named(committer)}`,
          '--message',
          'Create the collection',
        ])
      })
      return repository(dir)
    },
    open: (collectionId: string): Repository => repository(join(root, checked(collectionId))),
  }
}
