// The git store (components.md rule 3; decision-3, decision-25): one repository per git collection under the
// data directory, written only through commits made here. Git is called with `execFile`, never a shell or a
// wrapper, every argument a constant or a checked path; no system or global configuration, no hook and no
// transport is ever used, whatever a repository holds. One writer at a time per repository.
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { sshCommand } from './ssh.ts'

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
  // The files under the collection's folder changed between two commits.
  readonly changedSince: (from: string, to: string, folder: string) => Promise<readonly Changed[]>
  // A commit's first parent.
  readonly parentOf: (commit: string) => Promise<string>
  // A file as a commit holds it, or nothing where it has none.
  readonly fileAt: (commit: string, path: string) => Promise<string | undefined>
  // Who made a commit, as `Name <address>`.
  readonly authorOf: (commit: string) => Promise<string>
  // The remote branch fetched, its last commit; nothing when it has none yet (decision-28 point 2).
  readonly fetch: (remote: Remote) => Promise<string | undefined>
  // `theirs` joined to `HEAD` by one commit with both as parents: their tree with `folder` as `HEAD` holds it; the
  // working tree made that commit. `HEAD` itself when it already holds `theirs`, or there is none (point 3).
  readonly joined: (theirs: string | undefined, folder: string) => Promise<string>
  // `HEAD` pushed to the remote branch, never with force (point 4).
  readonly push: (remote: Remote) => Promise<void>
  // The files a commit holds under a folder.
  readonly filesIn: (commit: string, folder: string) => Promise<readonly string[]>
  // Whether `ancestor` is in the history of `descendant`.
  readonly contains: (descendant: string, ancestor: string) => Promise<boolean>
  // The last commit two histories share; git's empty tree when they share none.
  readonly base: (one: string, other: string) => Promise<string>
  // A folder renamed by one commit of `author`; nothing when it holds nothing.
  readonly moveFolder: (from: string, to: string, author: Person) => Promise<string | undefined>
}

// A remote branch and the credential that reaches it (FR-G-04): a token, sent in git's environment only, or an SSH
// key with the approved hosts as the only known hosts (decision-28 points 5 and 6).
export interface Remote {
  readonly address: string
  readonly branch: string
  readonly auth:
    | { readonly kind: 'token'; readonly user?: string; readonly token: string }
    | { readonly kind: 'ssh'; readonly key: string; readonly knownHosts: string }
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

// Git's empty tree, the base of two histories that share no commit.
const emptyTree = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'

// A name or an address as one line of a commit, with nothing that would end it or the address.
const line = (value: string): string => value.replaceAll(/[\r\n<>]/g, ' ').trim()
const named = (person: Person): string => `${line(person.name)} <${line(person.email)}>`

// The git on this host, checked at start (decision-25 point 1).
export const gitVersion = async (): Promise<string> => run(['--version'], process.env)

// Whether the computer's git may be used (FR-G-25): absent, older than the release that fixes the flaws published on
// 2026-11-10, or usable.
// ponytail: the version alone; the list of distributions' fixed releases comes with task-109.
export type GitState = 'usable' | 'missing' | 'outdated'
export const gitState = async (): Promise<GitState> => {
  const version = await gitVersion().catch(() => undefined)
  if (version === undefined) return 'missing'
  return gitIsRecentEnough(version) ? 'usable' : 'outdated'
}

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

  const git = async (
    dir: string,
    args: readonly string[],
    more: {
      readonly config?: readonly string[]
      readonly env?: Readonly<Record<string, string>>
    } = {},
  ): Promise<string> => {
    const { config, hooks } = await isolated()
    return run(
      [
        '-c',
        `core.hooksPath=${hooks}`,
        '-c',
        'core.fsmonitor=false',
        '-c',
        'protocol.allow=never',
        ...(more.config ?? []).flatMap((each) => ['-c', each]),
        '-C',
        dir,
        ...args,
      ],
      {
        ...process.env,
        ...more.env,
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

  // Git reaching a remote: `https` and `ssh` only, no redirect followed, every object checked, the credential in the
  // environment or in a key file that lives for this call; any credential in what git says replaced by `***`.
  const remotely = async (
    dir: string,
    args: readonly string[],
    remote: Remote,
  ): Promise<string> => {
    const { hooks } = await isolated()
    const config = [
      'protocol.https.allow=always',
      'protocol.ssh.allow=always',
      'transfer.fsckObjects=true',
      'http.followRedirects=false',
      'submodule.recurse=false',
      'credential.helper=',
    ]
    const { auth } = remote
    const secret = auth.kind === 'token' ? auth.token : auth.key
    const keyFile = join(dirname(hooks), 'keys', randomUUID())
    try {
      let env: Record<string, string>
      if (auth.kind === 'token') {
        const basic = Buffer.from(`${auth.user ?? 'git'}:${auth.token}`).toString('base64')
        env = {
          GIT_CONFIG_COUNT: '1',
          GIT_CONFIG_KEY_0: 'http.extraHeader',
          GIT_CONFIG_VALUE_0: `Authorization: Basic ${basic}`,
        }
      } else {
        await mkdir(dirname(keyFile), { recursive: true, mode: 0o700 })
        // ssh reads a key only when its last line ends.
        await writeFile(keyFile, `${auth.key.trimEnd()}\n`, { mode: 0o600 })
        env = { GIT_SSH_COMMAND: sshCommand({ knownHosts: auth.knownHosts, key: keyFile }) }
      }
      // No program asked for a credential, whatever the host's environment names.
      return await git(dir, args, { config, env: { ...env, GIT_ASKPASS: '', SSH_ASKPASS: '' } })
    } catch (error) {
      // oxlint-disable-next-line preserve-caught-error -- the caught error may hold the credential: only its words go on, redacted
      throw new Error(
        String(error instanceof Error ? error.message : error).replaceAll(secret, '***'),
      )
    } finally {
      if (auth.kind === 'ssh') await rm(keyFile, { force: true })
    }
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
    changedSince: async (from, to, folder) => {
      const out = await git(dir, [
        'diff',
        '--name-status',
        '-z',
        '--find-renames',
        commitId(from),
        commitId(to),
        '--',
        checked(folder),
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
    fetch: async (remote) =>
      queued(dir, async () => {
        const branch = `refs/heads/${remote.branch}`
        const listed = await remotely(
          dir,
          ['ls-remote', '--heads', '--', remote.address, branch],
          remote,
        )
        if (listed === '') return undefined
        await remotely(
          dir,
          [
            'fetch',
            '--quiet',
            '--no-tags',
            '--no-recurse-submodules',
            '--',
            remote.address,
            `+${branch}:refs/homelab/remote`,
          ],
          remote,
        )
        return git(dir, ['rev-parse', '--verify', 'refs/homelab/remote^{commit}'])
      }),
    joined: async (theirs, folder) =>
      queued(dir, async () => {
        const head = await git(dir, ['rev-parse', 'HEAD'])
        if (theirs === undefined) return head
        const ours = commitId(head)
        const remote = commitId(theirs)
        const contained = await git(dir, ['merge-base', '--is-ancestor', remote, ours]).then(
          () => true,
          () => false,
        )
        if (contained) return head
        const { hooks } = await isolated()
        const index = { env: { GIT_INDEX_FILE: join(dirname(hooks), `index-${randomUUID()}`) } }
        const at = checked(folder)
        try {
          await git(dir, ['read-tree', remote], index)
          await git(
            dir,
            ['rm', '-r', '--cached', '--force', '--quiet', '--ignore-unmatch', '--', at],
            index,
          )
          if ((await git(dir, ['ls-tree', '--name-only', ours, '--', at])) !== '')
            await git(dir, ['read-tree', `--prefix=${at}/`, `${ours}:${at}`], index)
          const tree = await git(dir, ['write-tree'], index)
          const joined = await git(
            dir,
            ['commit-tree', tree, '-p', ours, '-p', remote, '-m', 'Join the repository’s branch'],
            {
              env: {
                GIT_AUTHOR_NAME: line(committer.name),
                GIT_AUTHOR_EMAIL: line(committer.email),
              },
            },
          )
          await git(dir, ['reset', '--quiet', '--hard', commitId(joined)])
          return joined
        } finally {
          await rm(index.env.GIT_INDEX_FILE, { force: true })
        }
      }),
    push: async (remote) =>
      queued(dir, async () => {
        await remotely(
          dir,
          ['push', '--quiet', '--', remote.address, `HEAD:refs/heads/${remote.branch}`],
          remote,
        )
      }),
    filesIn: async (commit, folder) => {
      const listed = await git(dir, [
        'ls-tree',
        '-r',
        '--name-only',
        commitId(commit),
        '--',
        checked(folder),
      ])
      return listed === '' ? [] : listed.split('\n')
    },
    base: async (one, other) =>
      git(dir, ['merge-base', commitId(one), commitId(other)]).catch(() => emptyTree),
    moveFolder: async (from, to, author) =>
      queued(dir, async () => {
        if ((await git(dir, ['ls-files', '--', checked(from)])) === '') return undefined
        await mkdir(dirname(join(dir, checked(to))), { recursive: true })
        await git(dir, ['mv', '--', from, to])
        return commitStaged(dir, author, `Move the documents to ${to}`)
      }),
    contains: async (descendant, ancestor) =>
      git(dir, ['merge-base', '--is-ancestor', commitId(ancestor), commitId(descendant)]).then(
        () => true,
        () => false,
      ),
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
    // A bound subtree's repository removed with its binding: its documents are back in the database alone.
    remove: async (key: string): Promise<void> => {
      const dir = join(root, checked(key))
      await queued(dir, async () => rm(dir, { recursive: true, force: true }))
    },
    // Every repository written into one bundle each, `<name>.bundle` in `into`, between its commits (NFR-031,
    // decision-8 point 5); the names bundled.
    bundleAll: async (into: string): Promise<readonly string[]> => {
      const names = (await readdir(root, { withFileTypes: true }).catch(() => []))
        .filter((entry) => entry.isDirectory() && entry.name !== '.git-isolation')
        .map((entry) => entry.name)
      await mkdir(into, { recursive: true })
      for (const name of names) {
        const dir = join(root, name)
        await queued(dir, async () =>
          git(dir, ['bundle', 'create', '--quiet', join(into, `${name}.bundle`), '--all']),
        )
      }
      return names
    },
  }
}
