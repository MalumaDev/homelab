// SSH for git remotes (FR-G-04, FR-G-05; decision-28 point 6): a host's keys read with `ssh-keyscan`, shown by their
// SHA-256 fingerprints for an administrator to approve; the approved keys the only known hosts of the command
// that reaches a remote, with strict host-key checking, the one key given and no prompt.
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import { z } from 'zod'

// A host name or an IP address: never an option, a user, a path or anything a shell reads.
export const sshHost = z
  .string()
  .max(253)
  .refine(
    (host) =>
      isIP(host) !== 0 ||
      /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i.test(
        host,
      ),
    'not a host name',
  )
export const sshPort = z.number().int().min(1).max(65_535).default(22)

export interface ScannedKey {
  readonly type: string
  // The public key, base64, as a known-hosts line holds it.
  readonly key: string
  readonly fingerprint: string
}

export type Scan = (host: string, port: number) => Promise<readonly ScannedKey[]>

// As `ssh-keygen -l` shows it: SHA-256 of the key's bytes, base64 without padding.
export const fingerprintOf = (key: string): string =>
  `SHA256:${createHash('sha256').update(Buffer.from(key, 'base64')).digest('base64').replace(/=+$/, '')}`

const hostName = (host: string, port: number): string =>
  port === 22 ? host : `[${host}]:${String(port)}`

// The keys a scan printed for this host, each once.
export const keysScanned = (printed: string, host: string, port: number): ScannedKey[] => {
  const keys = new Map<string, ScannedKey>()
  for (const line of printed.split('\n')) {
    const [name, type, key] = line.trim().split(/\s+/)
    if (name !== hostName(host, port) || type === undefined || key === undefined) continue
    if (!/^[a-z0-9@.-]+$/.test(type) || !/^[A-Za-z0-9+/]+={0,2}$/.test(key)) continue
    keys.set(`${type} ${key}`, { type, key, fingerprint: fingerprintOf(key) })
  }
  return [...keys.values()]
}

// ponytail: `ssh-keyscan` waits 5 s for a host; a host that answers slower is not offered.
export const scanHost: Scan = async (host, port) =>
  new Promise((resolve, reject) => {
    execFile(
      'ssh-keyscan',
      ['-T', '5', '-p', String(port), '--', host],
      { timeout: 15_000 },
      (error, stdout) => {
        // ssh-keyscan exits 1 when one key type is not offered; what it printed is still the answer.
        if (error !== null && stdout === '') reject(new Error(`ssh-keyscan: ${error.message}`))
        else resolve(keysScanned(stdout, host, port))
      },
    )
  })

export const knownHostsLine = (approved: {
  readonly host: string
  readonly port: number
  readonly type: string
  readonly key: string
}): string => `${hostName(approved.host, approved.port)} ${approved.type} ${approved.key}`

// `GIT_SSH_COMMAND`, read by a shell: every path is the server's own, quoted.
export const sshCommand = (paths: { readonly knownHosts: string; readonly key: string }): string =>
  [
    'ssh -F none',
    '-o BatchMode=yes',
    '-o StrictHostKeyChecking=yes',
    `-o "UserKnownHostsFile=${paths.knownHosts}"`,
    '-o GlobalKnownHostsFile=none',
    '-o UpdateHostKeys=no',
    '-o IdentitiesOnly=yes',
    `-o "IdentityFile=${paths.key}"`,
  ].join(' ')
