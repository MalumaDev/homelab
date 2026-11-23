// Bindings (components.md `git`; FR-G-01, FR-G-04, FR-G-06; decision-28): a git collection bound to a branch and a
// folder of an external repository, by the system's administrators for a shared one and by its owner for a
// personal one, with a credential they may use. Bound only when the folder or the collection holds no document
// (AC-G-01-4); synced at once, then whenever the binding changes. The host's secret is made with the binding and
// shown once; no credential is ever returned. Each change audited.
import { randomBytes, randomUUID } from 'node:crypto'
import { binding, bindingChange, bindingMade, type BindingChange } from '@homelab/contract/bindings'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { collectionOf } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { usableCredentials } from './credentials.ts'
import type { GitStore, Remote } from './git-store.ts'
import { open, seal } from './sealed.ts'
import { knownHostsPath } from './ssh-hosts.ts'
import type { GitDocuments } from './tree-recorder.ts'

const byId = z.object({ id: z.string().max(100) })

export const registerBindings = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  git: Readonly<GitStore>,
  documents: GitDocuments,
  key: Buffer,
  dataDir: string,
  now: () => Date,
): void => {
  // The git collection, when the member may bind it: a shared one by the system's administrators, a personal one by
  // its owner. One they may not read does not exist for them.
  const bindable = async (member: Member, collectionId: string) => {
    const place = await collectionOf(db, collectionId)
    if (place === undefined || !collectionRights(member, place).read)
      throw httpError(404, 'no such collection')
    const allowed = place.kind === 'personal' ? place.ownerId === member.id : member.isAdmin
    if (!allowed)
      throw httpError(403, 'only an administrator, or a personal collection’s owner, binds it')
    const row = await db
      .selectFrom('collections')
      .select(['storage'])
      .where('id', '=', collectionId)
      .executeTakeFirstOrThrow()
    // ponytail: a database collection's subtree binds with S9a step 5b.
    if (row.storage !== 'git') throw httpError(400, 'only a git collection is bound yet', 'not_git')
    return place
  }

  // The remote as the member reaches it, with a credential they may use.
  const remoteOf = async (member: Member, change: BindingChange): Promise<Remote> => {
    const found = await usableCredentials(db, member)
      .where('git_credentials.id', '=', change.credentialId)
      .executeTakeFirst()
    if (found === undefined)
      throw httpError(400, 'not a credential you may use', 'credential_not_usable')
    const { sealed } = await db
      .selectFrom('git_credentials')
      .select('sealed')
      .where('id', '=', found.id)
      .executeTakeFirstOrThrow()
    const secret = open(key, found.id, sealed)
    return {
      address: change.address,
      branch: change.branch,
      auth:
        found.kind === 'ssh'
          ? { kind: 'ssh', key: secret, knownHosts: knownHostsPath(dataDir) }
          : {
              kind: 'token',
              token: secret,
              ...(found.user_name === null ? {} : { user: found.user_name }),
            },
    }
  }

  // Synced, what happened kept for the git mark (FR-G-17); a remote that refused told as git said it.
  const synced = async (
    bindingId: string,
    collectionId: string,
    remote: Remote,
    folder: string,
    member: Member,
  ) => {
    try {
      const pushed = await documents.sync(collectionId, remote, folder, member)
      const at = now().toISOString()
      await db
        .updateTable('git_bindings')
        .set({ fetched_at: at, error: null, ...(pushed ? { pushed_at: at } : {}) })
        .where('id', '=', bindingId)
        .execute()
    } catch (error) {
      const said = error instanceof Error ? error.message : 'the remote refused'
      app.log.warn({ binding: bindingId, said }, 'a sync with a remote failed')
      await db
        .updateTable('git_bindings')
        .set({ error: said })
        .where('id', '=', bindingId)
        .execute()
      throw httpError(502, said, 'remote_refused')
    }
  }

  app.post(
    '/api/collections/:id/binding',
    {
      schema: {
        params: byId,
        body: bindingChange,
        response: { 201: bindingMade, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const collectionId = request.params.id
      await bindable(member, collectionId)
      const change = request.body
      const remote = await remoteOf(member, change)
      const bound = await db
        .selectFrom('git_bindings')
        .select('id')
        .where('collection_id', '=', collectionId)
        .executeTakeFirst()
      if (bound !== undefined)
        throw httpError(409, 'the collection is bound already', 'already_bound')
      // One side empty (AC-G-01-4): the folder's files on the branch, and the collection's documents.
      const repository = git.open(collectionId)
      let theirs: string | undefined
      try {
        theirs = await repository.fetch(remote)
      } catch (error) {
        throw httpError(
          502,
          error instanceof Error ? error.message : 'the remote refused',
          'remote_refused',
        )
      }
      const files =
        theirs === undefined
          ? []
          : (await repository.filesIn(theirs, change.folder)).filter(
              (path) => path.endsWith('.md') && !path.startsWith(`${change.folder}/assets/`),
            )
      const held = await db
        .selectFrom('documents')
        .select('id')
        .where('collection_id', '=', collectionId)
        .where('template', '=', 0)
        .where('status', '!=', 'trashed')
        .executeTakeFirst()
      if (files.length > 0 && held !== undefined)
        throw httpError(
          409,
          'the folder and the collection both hold documents',
          'both_hold_documents',
        )
      const id = randomUUID()
      const hookSecret = randomBytes(32).toString('base64url')
      await withAudit(
        db,
        async (trx) =>
          trx
            .insertInto('git_bindings')
            .values({
              id,
              collection_id: collectionId,
              address: change.address,
              branch: change.branch,
              folder: change.folder,
              credential_id: change.credentialId,
              per_member: change.perMember ? 1 : 0,
              hook_secret: seal(key, id, hookSecret),
              created_by: member.id,
              created_at: now().toISOString(),
            })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'binding.create',
          target: { kind: 'collection', id: collectionId },
          outcome: 'done',
        }),
        now,
      )
      try {
        await synced(id, collectionId, remote, change.folder, member)
      } catch (error) {
        // A binding whose first sync fails is not kept: nothing was pushed.
        await db.deleteFrom('git_bindings').where('id', '=', id).execute()
        throw error
      }
      return reply.code(201).send({ id, hookSecret })
    },
  )

  // Repository, branch, folder or credential changed, by whoever may bind the collection; synced at once.
  app.put(
    '/api/collections/:id/binding',
    {
      schema: {
        params: byId,
        body: bindingChange,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const collectionId = request.params.id
      await bindable(member, collectionId)
      const found = await db
        .selectFrom('git_bindings')
        .select('id')
        .where('collection_id', '=', collectionId)
        .executeTakeFirst()
      if (found === undefined) throw httpError(404, 'the collection is not bound')
      const change = request.body
      const remote = await remoteOf(member, change)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('git_bindings')
            .set({
              address: change.address,
              branch: change.branch,
              folder: change.folder,
              credential_id: change.credentialId,
              per_member: change.perMember ? 1 : 0,
            })
            .where('id', '=', found.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'binding.change',
          target: { kind: 'collection', id: collectionId },
          outcome: 'done',
        }),
        now,
      )
      await synced(found.id, collectionId, remote, change.folder, member)
      return reply.code(204).send(null)
    },
  )

  app.get(
    '/api/collections/:id/binding',
    { schema: { params: byId, response: { 200: binding, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      await bindable(member, request.params.id)
      const row = await db
        .selectFrom('git_bindings')
        .leftJoin('git_credentials', 'git_credentials.id', 'git_bindings.credential_id')
        .select([
          'git_bindings.id',
          'git_bindings.address',
          'git_bindings.branch',
          'git_bindings.folder',
          'git_bindings.per_member',
          'git_bindings.fetched_at',
          'git_bindings.pushed_at',
          'git_bindings.called_at',
          'git_bindings.error',
          'git_credentials.kind',
          'git_credentials.name',
        ])
        .where('git_bindings.collection_id', '=', request.params.id)
        .executeTakeFirst()
      if (row === undefined) throw httpError(404, 'the collection is not bound')
      return {
        id: row.id,
        address: row.address,
        branch: row.branch,
        folder: row.folder,
        perMember: row.per_member === 1,
        credential:
          row.kind === null || row.name === null
            ? null
            : { kind: row.kind === 'ssh' ? ('ssh' as const) : ('token' as const), name: row.name },
        fetchedAt: row.fetched_at,
        pushedAt: row.pushed_at,
        calledAt: row.called_at,
        error: row.error,
      }
    },
  )

  // Unbound: a git collection keeps its repository and its documents (FR-G-01, FR-B-01).
  app.delete(
    '/api/collections/:id/binding',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const collectionId = request.params.id
      await bindable(member, collectionId)
      const removed = await db
        .selectFrom('git_bindings')
        .select('id')
        .where('collection_id', '=', collectionId)
        .executeTakeFirst()
      if (removed === undefined) throw httpError(404, 'the collection is not bound')
      await withAudit(
        db,
        async (trx) => trx.deleteFrom('git_bindings').where('id', '=', removed.id).execute(),
        () => ({
          actor: { member: member.id },
          action: 'binding.remove',
          target: { kind: 'collection', id: collectionId },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
