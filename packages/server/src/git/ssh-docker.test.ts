// A real SSH connection to a git host in a container (FR-G-05; decision-28 point 6): the approved hosts are the only
// known hosts, so ssh itself refuses a host not approved or whose key changed. Needs Docker; skipped without it.
import { execFile, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { knownHostsLine, scanHost, sshCommand, type ScannedKey } from './ssh.ts'

const docker = (() => {
  try {
    execFileSync('docker', ['version', '--format', '{{.Server.Version}}'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})()

const run = async (
  command: string,
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>> = process.env,
) =>
  new Promise<{ ok: boolean; out: string }>((resolve) => {
    execFile(command, args, { env: { ...env }, timeout: 120_000 }, (error, stdout, stderr) => {
      resolve({ ok: error === null, out: `${stdout}${stderr}` })
    })
  })

const image = 'homelab-test-sshd'
const started: string[] = []
afterEach(async () => {
  for (const id of started.splice(0)) await run('docker', ['rm', '--force', id])
})

// A container serving the repository at 127.0.0.1:`port` (any free port when 0), its keys once it answers.
const host = async (keys: string, port: number) => {
  const container = await run('docker', [
    'run',
    '--detach',
    '--publish',
    `127.0.0.1:${port === 0 ? '' : String(port)}:22`,
    '--volume',
    `${keys}:/keys:ro`,
    image,
  ])
  expect(container.out).toMatch(/^[0-9a-f]{12,}/)
  const id = container.out.trim()
  started.push(id)
  const published = await run('docker', ['port', id, '22/tcp'])
  const at = Number(/:(\d+)\s*$/m.exec(published.out)?.[1])
  let offered: readonly ScannedKey[] = []
  for (let tries = 0; offered.length === 0 && tries < 40; tries++) {
    offered = await scanHost('127.0.0.1', at).catch(() => [])
    if (offered.length === 0)
      await new Promise((wait) => {
        setTimeout(wait, 250)
      })
  }
  return { port: at, offered }
}

describe.skipIf(!docker)('a connection over SSH', () => {
  test('AC-G-05-1 refused to a host not approved and to one whose key changed; made once its key is approved', async () => {
    expect(
      (
        await run('docker', [
          'build',
          '--quiet',
          '--tag',
          image,
          join(import.meta.dirname, '../test/sshd'),
        ])
      ).ok,
    ).toBe(true)
    const dir = mkdtempSync(join(tmpdir(), 'homelab-ssh-'))
    const key = join(dir, 'id')
    expect((await run('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key])).ok).toBe(true)
    writeFileSync(join(dir, 'authorized_keys'), await readFile(`${key}.pub`, 'utf8'))
    const knownHosts = join(dir, 'known_hosts')
    writeFileSync(knownHosts, '')
    const env = { ...process.env, GIT_SSH_COMMAND: sshCommand({ knownHosts, key }) }
    const listed = async (port: number) =>
      run(
        'git',
        [
          '-c',
          'protocol.allow=never',
          '-c',
          'protocol.ssh.allow=always',
          'ls-remote',
          '--',
          `ssh://git@127.0.0.1:${String(port)}/srv/repo.git`,
        ],
        env,
      )

    const first = await host(dir, 0)
    expect(first.offered.length).toBeGreaterThan(0)
    // Not approved: no known host, refused.
    const refused = await listed(first.port)
    expect(refused).toMatchObject({ ok: false })
    expect(refused.out).toMatch(/Host key verification failed/)

    // Approved: its keys the known hosts, made.
    writeFileSync(
      knownHosts,
      first.offered
        .map(
          (offered) => `${knownHostsLine({ host: '127.0.0.1', port: first.port, ...offered })}\n`,
        )
        .join(''),
    )
    expect(await listed(first.port)).toMatchObject({ ok: true })

    // Another host at the same address, its keys new: refused.
    await run('docker', ['rm', '--force', started.splice(0)[0] ?? ''])
    const second = await host(dir, first.port)
    expect(second.offered.map((each) => each.fingerprint)).not.toEqual(
      first.offered.map((each) => each.fingerprint),
    )
    const changed = await listed(first.port)
    expect(changed).toMatchObject({ ok: false })
    expect(changed.out).toMatch(/HOST IDENTIFICATION HAS CHANGED|Host key verification failed/)
  }, 240_000)
})
