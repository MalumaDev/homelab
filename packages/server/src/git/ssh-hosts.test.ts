import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'
import type { ScannedKey } from './ssh.ts'

// Two synthetic keys, made for these tests with ssh-keygen.
const first: ScannedKey = {
  type: 'ssh-ed25519',
  key: 'AAAAC3NzaC1lZDI1NTE5AAAAIFBqKqEVbAfKsf9znxHgGpB/o1eFyXMNLP/7BfQSpOkF',
  fingerprint: 'SHA256:G5xOK96ICeESUxZqG5dwXU7lffNWgL5iBEhqh6xMIX8',
}
const second: ScannedKey = { ...first, fingerprint: 'SHA256:changed', key: 'AAAAchanged' }

// A host that offers what `offered` holds when scanned.
const setUp = async () => {
  const offered = { keys: [first] }
  const context = await team(
    {},
    () => new Date(),
    [],
    async () => Promise.resolve(offered.keys),
  )
  return { ...context, offered }
}

// Trusted SSH hosts (FR-G-05): an administrator reviews a host's fingerprints and approves them.
describe('trusted SSH hosts', () => {
  test('AC-G-05-1 an administrator scans a host, sees its fingerprints and approves them; the approved keys are the only known hosts', async () => {
    const { as, call, dataDir } = await setUp()
    const scanned = await call(as('sub-admin'), 'POST', '/api/ssh-hosts/scan', {
      host: 'git.example.test',
      port: 2222,
    })
    expect(scanned.statusCode).toBe(200)
    expect(scanned.json()).toEqual({
      host: 'git.example.test',
      port: 2222,
      keys: [{ type: 'ssh-ed25519', fingerprint: first.fingerprint }],
    })
    const approved = await call(as('sub-admin'), 'POST', '/api/ssh-hosts', {
      host: 'git.example.test',
      port: 2222,
      fingerprints: [first.fingerprint],
    })
    expect(approved.statusCode).toBe(201)
    const listed = field((await call(as('sub-admin'), 'GET', '/api/ssh-hosts')).json(), 'hosts')
    expect(listed).toMatchObject([
      {
        host: 'git.example.test',
        port: 2222,
        type: 'ssh-ed25519',
        fingerprint: first.fingerprint,
        approvedBy: 'Admin',
      },
    ])
    expect(await readFile(join(dataDir, 'ssh', 'known_hosts'), 'utf8')).toBe(
      `[git.example.test]:2222 ssh-ed25519 ${first.key}\n`,
    )
  })

  test('AC-G-05-1 a key changed between the scan and the approval is not approved', async () => {
    const { as, call, offered } = await setUp()
    await call(as('sub-admin'), 'POST', '/api/ssh-hosts/scan', { host: 'git.example.test' })
    offered.keys = [second]
    const approved = await call(as('sub-admin'), 'POST', '/api/ssh-hosts', {
      host: 'git.example.test',
      fingerprints: [first.fingerprint],
    })
    expect(approved.statusCode).toBe(409)
    expect(field(approved.json(), 'code')).toBe('host_key_changed')
    expect(field((await call(as('sub-admin'), 'GET', '/api/ssh-hosts')).json(), 'hosts')).toEqual(
      [],
    )
  })

  test('removed by an administrator, and gone from the known hosts; each change audited', async () => {
    const { as, call, dataDir, db } = await setUp()
    await call(as('sub-admin'), 'POST', '/api/ssh-hosts', {
      host: 'git.example.test',
      fingerprints: [first.fingerprint],
    })
    const id = String(
      field(
        field(field((await call(as('sub-admin'), 'GET', '/api/ssh-hosts')).json(), 'hosts'), '0'),
        'id',
      ),
    )
    expect((await call(as('sub-admin'), 'DELETE', `/api/ssh-hosts/${id}`)).statusCode).toBe(204)
    expect(await readFile(join(dataDir, 'ssh', 'known_hosts'), 'utf8')).toBe('')
    const actions = await db
      .selectFrom('audit')
      .select('action')
      .where('target_kind', '=', 'ssh_host')
      .execute()
    expect(actions.map((each) => each.action)).toEqual(['ssh_host.approve', 'ssh_host.remove'])
  })

  test('only an administrator scans, lists, approves or removes; a host name that is not one is refused', async () => {
    const { as, call } = await setUp()
    for (const account of ['sub-reader', 'sub-coll-admin', 'sub-outsider']) {
      expect(
        (await call(as(account), 'POST', '/api/ssh-hosts/scan', { host: 'git.example.test' }))
          .statusCode,
      ).toBe(403)
      expect((await call(as(account), 'GET', '/api/ssh-hosts')).statusCode).toBe(403)
      expect(
        (
          await call(as(account), 'POST', '/api/ssh-hosts', {
            host: 'git.example.test',
            fingerprints: [first.fingerprint],
          })
        ).statusCode,
      ).toBe(403)
      expect((await call(as(account), 'DELETE', '/api/ssh-hosts/any')).statusCode).toBe(403)
    }
    expect(
      (await call(as('sub-admin'), 'POST', '/api/ssh-hosts/scan', { host: '-oProxyCommand=calc' }))
        .statusCode,
    ).toBe(400)
  })
})
