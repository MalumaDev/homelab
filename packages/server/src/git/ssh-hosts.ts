// Trusted SSH hosts (components.md `git`; FR-G-05; decision-28 point 6): an administrator scans a host, checks its
// fingerprints against those its git host publishes and approves them; the approved keys, written to
// `<data directory>/ssh/known_hosts` at start and at each change, are the only known hosts of a connection over
// SSH, so a host not approved, or whose key changed, is refused by ssh itself. Each change audited.
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorResponse } from '@homelab/contract/errors'
import { approvedHosts, hostAddress, hostApproval, hostScan } from '@homelab/contract/ssh-hosts'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { knownHostsLine, sshHost, type Scan } from './ssh.ts'

const byId = z.object({ id: z.string().max(100) })

// The host as written, once it is a host name or an address.
const checked = (host: string): string => {
  if (!sshHost.safeParse(host).success) throw httpError(400, 'not a host name', 'not_a_host')
  return host
}

export const knownHostsPath = (dataDir: string): string => join(dataDir, 'ssh', 'known_hosts')

export const registerSshHosts = async (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  dataDir: string,
  scan: Scan,
  now: () => Date,
): Promise<void> => {
  const writeKnownHosts = async () => {
    const rows = await db
      .selectFrom('ssh_hosts')
      .select(['host', 'port', 'key_type', 'public_key'])
      .orderBy('host')
      .orderBy('port')
      .orderBy('key_type')
      .execute()
    await mkdir(join(dataDir, 'ssh'), { recursive: true })
    await writeFile(
      knownHostsPath(dataDir),
      rows
        .map((row) => `${knownHostsLine({ ...row, type: row.key_type, key: row.public_key })}\n`)
        .join(''),
      { mode: 0o600 },
    )
  }
  await writeKnownHosts()

  const administrator = async (request: FastifyRequest) => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator manages SSH hosts')
    return member
  }
  app.post(
    '/api/ssh-hosts/scan',
    { schema: { body: hostAddress, response: { 200: hostScan, default: errorResponse } } },
    async (request, _reply) => {
      await administrator(request)
      const { port } = request.body
      const host = checked(request.body.host)
      const keys = await scan(host, port).catch(() => [])
      if (keys.length === 0) throw httpError(422, 'the host offered no key', 'no_host_key')
      return { host, port, keys: keys.map(({ type, fingerprint }) => ({ type, fingerprint })) }
    },
  )

  // The host scanned again: the keys approved are those it offers now whose fingerprints the administrator checked;
  // one checked and no longer offered is a key changed since, and nothing is approved.
  app.post(
    '/api/ssh-hosts',
    { schema: { body: hostApproval, response: { 201: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await administrator(request)
      const { port, fingerprints } = request.body
      const host = checked(request.body.host)
      const offered = await scan(host, port).catch(() => [])
      const approved = offered.filter((key) => fingerprints.includes(key.fingerprint))
      if (approved.length !== new Set(fingerprints).size)
        throw httpError(409, 'the host no longer offers a key that was checked', 'host_key_changed')
      for (const key of approved) {
        const id = randomUUID()
        await withAudit(
          db,
          async (trx) =>
            trx
              .insertInto('ssh_hosts')
              .values({
                id,
                host,
                port,
                key_type: key.type,
                public_key: key.key,
                fingerprint: key.fingerprint,
                approved_by: member.id,
                approved_at: now().toISOString(),
              })
              .onConflict((conflict) =>
                conflict.columns(['host', 'port', 'key_type']).doUpdateSet({
                  public_key: key.key,
                  fingerprint: key.fingerprint,
                  approved_by: member.id,
                  approved_at: now().toISOString(),
                }),
              )
              .execute(),
          () => ({
            actor: { member: member.id },
            action: 'ssh_host.approve',
            target: { kind: 'ssh_host', id },
            outcome: 'done',
          }),
          now,
        )
      }
      await writeKnownHosts()
      return reply.code(201).send(null)
    },
  )

  app.get(
    '/api/ssh-hosts',
    { schema: { response: { 200: approvedHosts, default: errorResponse } } },
    async (request, _reply) => {
      await administrator(request)
      const rows = await db
        .selectFrom('ssh_hosts')
        .innerJoin('members', 'members.id', 'ssh_hosts.approved_by')
        .select([
          'ssh_hosts.id',
          'ssh_hosts.host',
          'ssh_hosts.port',
          'ssh_hosts.key_type',
          'ssh_hosts.fingerprint',
          'ssh_hosts.approved_at',
          'members.display_name',
        ])
        .orderBy('ssh_hosts.host')
        .orderBy('ssh_hosts.port')
        .orderBy('ssh_hosts.key_type')
        .execute()
      return {
        hosts: rows.map((row) => ({
          id: row.id,
          host: row.host,
          port: row.port,
          type: row.key_type,
          fingerprint: row.fingerprint,
          approvedBy: row.display_name,
          approvedAt: row.approved_at,
        })),
      }
    },
  )

  app.delete(
    '/api/ssh-hosts/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await administrator(request)
      const { id } = request.params
      const found = await db
        .selectFrom('ssh_hosts')
        .select('id')
        .where('id', '=', id)
        .executeTakeFirst()
      if (found === undefined) throw httpError(404, 'no such host')
      await withAudit(
        db,
        async (trx) => trx.deleteFrom('ssh_hosts').where('id', '=', id).execute(),
        () => ({
          actor: { member: member.id },
          action: 'ssh_host.remove',
          target: { kind: 'ssh_host', id },
          outcome: 'done',
        }),
        now,
      )
      await writeKnownHosts()
      return reply.code(204).send(null)
    },
  )
}
