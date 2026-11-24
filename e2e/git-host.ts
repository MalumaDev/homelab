// The test git host as the end-to-end tests meet it (S9a's exit): served over HTTPS by e2e/serve.ts on the bare
// repositories of `E2E_HOST_DIR`, which the tests make and read with git alone, as someone at the host would.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const hostPort = 9443
// Synthetic: the one token the host lets in.
export const hostToken = 'e2e-synthetic-host-token'

const bare = (name: string): string => join(process.env['E2E_HOST_DIR'] ?? '', `${name}.git`)
const git = (...args: readonly string[]): string =>
  execFileSync('git', args, { encoding: 'utf8' }).trim()

// An empty repository on the host, and the address the system reaches it at.
export const hostRepository = (name: string): string => {
  git('init', '--quiet', '--bare', '--initial-branch=main', bare(name))
  git('--git-dir', bare(name), 'config', 'http.receivepack', 'true')
  return `https://127.0.0.1:${String(hostPort)}/${name}.git`
}

// A file on the branch, or nothing.
export const hostFile = (name: string, path: string): string | undefined => {
  try {
    return git('--git-dir', bare(name), 'show', `main:${path}`)
  } catch {
    return undefined
  }
}

// Who wrote each commit and what it says, the latest first.
export const hostLog = (name: string): string => {
  try {
    return git('--git-dir', bare(name), 'log', '--format=%an|%s', 'main')
  } catch {
    return ''
  }
}

// A commit pushed to the branch by someone outside the system.
export const pushOutside = (name: string, path: string, change: (text: string) => string): void => {
  const work = join(mkdtempSync(join(tmpdir(), 'homelab-e2e-work-')), 'work')
  git('-c', 'core.autocrlf=false', 'clone', '--quiet', '--branch', 'main', bare(name), work)
  const file = join(work, path)
  writeFileSync(file, change(git('-C', work, 'show', `HEAD:${path}`)))
  git('-C', work, 'add', '--all')
  git(
    '-C',
    work,
    '-c',
    'user.name=Someone Outside',
    '-c',
    'user.email=outside@example.test',
    'commit',
    '--quiet',
    '--message',
    'Outside',
  )
  git('-C', work, 'push', '--quiet', 'origin', 'main')
}
