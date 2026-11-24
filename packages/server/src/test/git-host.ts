// A git host over HTTPS for one test of bindings (FR-G-01 to FR-G-04), closed with it: the server of git-https.ts on
// a directory of its own. Repositories are bare, made empty or from files, and read back with git.
import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { onTestFinished } from 'vitest'
import { serveGitHost } from './git-https.ts'

const git = async (args: readonly string[], cwd?: string): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      { cwd, env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } },
      (error, stdout, stderr) => {
        if (error === null) resolve(stdout.trim())
        else reject(new Error(`${args.join(' ')}: ${stderr}`))
      },
    )
  })

export const gitHost = async (token: string) => {
  const root = mkdtempSync(join(tmpdir(), 'homelab-host-'))
  const { calls, state, port, close } = await serveGitHost(token, root)
  onTestFinished(close)
  const bare = (name: string) => join(root, `${name}.git`)
  return {
    calls,
    refuse: (on: boolean) => {
      state.refusing = on
    },
    address: (name: string) => `https://127.0.0.1:${String(port)}/${name}.git`,
    // An empty repository, or one whose branch `main` holds these files.
    repository: async (name: string, files: Readonly<Record<string, string>> = {}) => {
      await git(['init', '--quiet', '--bare', '--initial-branch=main', bare(name)])
      await git(['config', 'http.receivepack', 'true'], bare(name))
      if (Object.keys(files).length === 0) return
      const work = mkdtempSync(join(tmpdir(), 'homelab-work-'))
      await git(['init', '--quiet', '--initial-branch=main', work])
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(work, path)), { recursive: true })
        writeFileSync(join(work, path), text)
      }
      await git(['add', '--all'], work)
      await git(
        [
          '-c',
          'user.name=Someone',
          '-c',
          'user.email=someone@example.test',
          'commit',
          '--quiet',
          '--message',
          'Start',
        ],
        work,
      )
      await git(['push', '--quiet', bare(name), 'main'], work)
    },
    // A file on the branch, or nothing.
    file: async (name: string, path: string, branch = 'main') =>
      git(['--git-dir', bare(name), 'show', `${branch}:${path}`]).catch(() => undefined),
    log: async (name: string, branch = 'main') =>
      git(['--git-dir', bare(name), 'log', '--format=%an|%s', branch]),
    // A commit made on the branch by someone outside the system.
    commit: async (name: string, files: Readonly<Record<string, string>>, branch = 'main') => {
      const work = mkdtempSync(join(tmpdir(), 'homelab-work-'))
      await git(['clone', '--quiet', '--branch', branch, bare(name), work])
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(work, path)), { recursive: true })
        writeFileSync(join(work, path), text)
      }
      await git(['add', '--all'], work)
      await git(
        [
          '-c',
          'user.name=Someone',
          '-c',
          'user.email=someone@example.test',
          'commit',
          '--quiet',
          '--message',
          'Outside',
        ],
        work,
      )
      await git(['push', '--quiet', 'origin', branch], work)
    },
  }
}
