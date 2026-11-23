import { describe, expect, test } from 'vitest'
import { fingerprintOf, keysScanned, knownHostsLine, sshCommand, sshHost } from './ssh.ts'

// A key made for this test with ssh-keygen; its fingerprint as `ssh-keygen -l` prints it.
const key = 'AAAAC3NzaC1lZDI1NTE5AAAAIFBqKqEVbAfKsf9znxHgGpB/o1eFyXMNLP/7BfQSpOkF'
const fingerprint = 'SHA256:G5xOK96ICeESUxZqG5dwXU7lffNWgL5iBEhqh6xMIX8'

// SSH hosts and the command a remote is reached with (FR-G-05; decision-28 point 6).
describe('ssh', () => {
  test('a key’s SHA-256 fingerprint, as OpenSSH shows it', () => {
    expect(fingerprintOf(key)).toBe(fingerprint)
  })

  test('what ssh-keyscan prints, each key once, comments and other hosts left out', () => {
    const printed = [
      '# git.example.test:22 SSH-2.0-OpenSSH_10.2',
      `git.example.test ssh-ed25519 ${key}`,
      `git.example.test ssh-ed25519 ${key}`,
      `other.example.test ssh-ed25519 ${key}`,
      'git.example.test not-a-key',
    ].join('\n')
    expect(keysScanned(printed, 'git.example.test', 22)).toEqual([
      { type: 'ssh-ed25519', key, fingerprint },
    ])
    expect(
      keysScanned(`[git.example.test]:2222 ssh-ed25519 ${key}\n`, 'git.example.test', 2222),
    ).toEqual([{ type: 'ssh-ed25519', key, fingerprint }])
  })

  test('an approved key as a known-hosts line, its port in brackets when not 22', () => {
    expect(knownHostsLine({ host: 'git.example.test', port: 22, type: 'ssh-ed25519', key })).toBe(
      `git.example.test ssh-ed25519 ${key}`,
    )
    expect(knownHostsLine({ host: 'git.example.test', port: 2222, type: 'ssh-ed25519', key })).toBe(
      `[git.example.test]:2222 ssh-ed25519 ${key}`,
    )
  })

  test('a host name is a name or an address, never an option or anything else', () => {
    for (const host of ['git.example.test', 'gitea', '192.0.2.10', '2001:db8::1'])
      expect(sshHost.safeParse(host).success).toBe(true)
    for (const host of ['-oProxyCommand=x', 'a b', 'a;b', '', 'host/path', 'user@host'])
      expect(sshHost.safeParse(host).success).toBe(false)
  })

  test('the command: strict host-key checking against the approved hosts only, the one key, no prompt', () => {
    const command = sshCommand({ knownHosts: '/data/ssh/known_hosts', key: '/data/ssh/keys/one' })
    for (const option of [
      '-F none',
      '-o BatchMode=yes',
      '-o StrictHostKeyChecking=yes',
      '-o "UserKnownHostsFile=/data/ssh/known_hosts"',
      '-o GlobalKnownHostsFile=none',
      '-o UpdateHostKeys=no',
      '-o IdentitiesOnly=yes',
      '-o "IdentityFile=/data/ssh/keys/one"',
    ])
      expect(command).toContain(option)
  })
})
