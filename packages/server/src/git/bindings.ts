// Bindings (components.md `git`; FR-G-01, FR-G-04, FR-G-06; decision-28): a git collection bound to a branch and a
// folder of an external repository, by the system's administrators for a shared one and by its owner for a
// personal one, with a credential they may use. Bound only when the folder or the collection holds no document
// (AC-G-01-4); synced at once, then whenever the binding changes. The host's secret is made with the binding and
// shown once; no credential is ever returned. Each change audited.
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import {
  binding,
  bindingChange,
  bindingList,
  bindingMade,
  type BindingChange,
} from '@homelab/contract/bindings'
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
import type { Actor, GitDocuments } from './tree-recorder.ts'

const byId = z.object({ id: z.string().max(100) })

// Two secrets compared in constant time.
const same = (given: string, expected: string): boolean =>
  given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))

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
    return {
      address: change.address,
      branch: change.branch,
      auth: await credentialOf(found.id, found.kind, found.user_name),
    }
  }

  // A version's commit pushed (FR-G-02), with its author's own credential first when the binding asks for it, the
  // binding's otherwise (FR-G-04); the author named by the commit either way. A push refused is kept as the
  // binding's error and tried again (decision-28 point 4); nothing is lost, the commit stays.
  const syncAs = async (collectionId: string, memberId: string) => {
    const bound = await db
      .selectFrom('git_bindings')
      .leftJoin('git_credentials', 'git_credentials.id', 'git_bindings.credential_id')
      .select([
        'git_bindings.id',
        'git_bindings.address',
        'git_bindings.branch',
        'git_bindings.folder',
        'git_bindings.per_member',
        'git_bindings.credential_id',
        'git_credentials.kind',
        'git_credentials.user_name',
      ])
      .where('git_bindings.collection_id', '=', collectionId)
      .executeTakeFirst()
    if (bound === undefined) return
    const actor = await db
      .selectFrom('members')
      .select(['id', 'display_name as name', 'email'])
      .where('id', '=', memberId)
      .executeTakeFirst()
    if (actor === undefined) return
    // ponytail: a member's own is the first of theirs, by name, of the binding's kind; a choice per binding if
    // members ever keep several for one host.
    const own =
      bound.per_member === 1 && bound.kind !== null
        ? await db
            .selectFrom('git_credentials')
            .select(['id', 'kind', 'user_name'])
            .where('owner_id', '=', memberId)
            .where('kind', '=', bound.kind)
            .orderBy('name')
            .executeTakeFirst()
        : undefined
    const used =
      own ??
      (bound.credential_id === null || bound.kind === null
        ? undefined
        : { id: bound.credential_id, kind: bound.kind, user_name: bound.user_name })
    if (used === undefined) {
      await db
        .updateTable('git_bindings')
        .set({ error: 'the binding’s credential was deleted' })
        .where('id', '=', bound.id)
        .execute()
      return
    }
    const remote: Remote = {
      address: bound.address,
      branch: bound.branch,
      auth: await credentialOf(used.id, used.kind, used.user_name),
    }
    await synced(bound.id, collectionId, remote, bound.folder, actor)
  }
  const pushFor = async (collectionId: string, memberId: string) =>
    syncAs(collectionId, memberId).catch(() => undefined)
  documents.onRecorded(pushFor)

  // Checks for changes in the repository (FR-G-03): one at a time for a binding, joined by whoever asks meanwhile;
  // none within a minute of the last one's start. ponytail: kept in this process, as the git store's queues are.
  const checks = new Map<
    string,
    { running?: Promise<void> | undefined; startedAt: number; later?: NodeJS.Timeout | undefined }
  >()
  const minute = 60_000
  const check = async (
    bindingId: string,
    collectionId: string,
    memberId: string,
  ): Promise<void> => {
    const state = checks.get(bindingId) ?? { startedAt: 0 }
    checks.set(bindingId, state)
    if (state.running !== undefined) return state.running
    const left = state.startedAt + minute - Date.now()
    if (left > 0)
      throw httpError(429, 'a check ran less than a minute ago', 'check_too_soon', [
        { path: 'check', code: 'too_soon', limit: Math.ceil(left / 1000) },
      ])
    state.startedAt = Date.now()
    state.running = syncAs(collectionId, memberId).finally(() => {
      state.running = undefined
    })
    return state.running
  }
  // The git host's call: a check now, or as soon as a minute has passed since the last, never lost.
  const called = (bindingId: string, collectionId: string, memberId: string) => {
    const state = checks.get(bindingId)
    const left = state === undefined ? 0 : state.startedAt + minute - Date.now()
    if (state?.running === undefined && left <= 0) {
      void check(bindingId, collectionId, memberId).catch(() => undefined)
      return
    }
    if (state === undefined || state.later !== undefined) return
    state.later = setTimeout(
      () => {
        state.later = undefined
        void check(bindingId, collectionId, memberId).catch(() => undefined)
      },
      Math.max(left, 1000),
    )
    state.later.unref()
  }

  // "Check for updates now", for whoever may read the bound collection (FR-G-17); answered once it is done.
  app.post(
    '/api/collections/:id/binding/check',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const place = await collectionOf(db, request.params.id)
      if (place === undefined || !collectionRights(member, place).read)
        throw httpError(404, 'no such collection')
      const bound = await db
        .selectFrom('git_bindings')
        .select('id')
        .where('collection_id', '=', request.params.id)
        .executeTakeFirst()
      if (bound === undefined) throw httpError(404, 'the collection is not bound')
      await check(bound.id, request.params.id, member.id)
      return reply.code(204).send(null)
    },
  )

  // The git host's call (decision-28 point 8): no session; GitHub's, Gitea's and Forgejo's signature of the body or
  // GitLab's token, each with the binding's secret, compared in constant time; anything else the same refusal.
  void app.register((scope, _options, registered) => {
    scope.removeAllContentTypeParsers()
    scope.addContentTypeParser('*', { parseAs: 'buffer' }, (_request, body, done) => {
      done(null, body)
    })
    scope.post(
      '/api/git/hooks/:id',
      {
        config: { rateLimit: { max: 60, timeWindow: 60_000 } },
        schema: { params: byId, response: { 202: z.null(), default: errorResponse } },
      },
      async (request, reply) => {
        const refused = httpError(401, 'not the binding’s secret')
        const bound = await db
          .selectFrom('git_bindings')
          .select(['id', 'collection_id', 'created_by', 'hook_secret'])
          .where('id', '=', byId.parse(request.params).id)
          .executeTakeFirst()
        if (bound === undefined) throw refused
        const secret = open(key, bound.id, bound.hook_secret)
        const body = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0)
        const signature = request.headers['x-hub-signature-256']
        const gitlab = request.headers['x-gitlab-token']
        const signed =
          typeof signature === 'string' &&
          same(signature, `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`)
        const tokened = typeof gitlab === 'string' && same(gitlab, secret)
        if (!signed && !tokened) throw refused
        await db
          .updateTable('git_bindings')
          .set({ called_at: now().toISOString() })
          .where('id', '=', bound.id)
          .execute()
        called(bound.id, bound.collection_id, bound.created_by)
        return reply.code(202).send(null)
      },
    )
    registered()
  })
  // Bindings whose last push failed tried again every five minutes, as the member who bound them.
  const retry = setInterval(() => {
    void db
      .selectFrom('git_bindings')
      .select(['collection_id', 'created_by'])
      .where('error', 'is not', null)
      .execute()
      .then(async (failed) => {
        for (const each of failed) await pushFor(each.collection_id, each.created_by)
      })
  }, 300_000)
  retry.unref()
  app.addHook('onClose', (_instance, done) => {
    clearInterval(retry)
    done()
  })

  // A sealed credential as git takes it.
  const credentialOf = async (
    id: string,
    kind: string,
    user: string | null,
  ): Promise<Remote['auth']> => {
    const { sealed } = await db
      .selectFrom('git_credentials')
      .select('sealed')
      .where('id', '=', id)
      .executeTakeFirstOrThrow()
    const secret = open(key, id, sealed)
    return kind === 'ssh'
      ? { kind: 'ssh', key: secret, knownHosts: knownHostsPath(dataDir) }
      : { kind: 'token', token: secret, ...(user === null ? {} : { user }) }
  }

  // Synced, what happened kept for the git mark (FR-G-17); a remote that refused told as git said it.
  const synced = async (
    bindingId: string,
    collectionId: string,
    remote: Remote,
    folder: string,
    by: Actor,
  ) => {
    try {
      const pushed = await documents.sync(collectionId, remote, folder, by)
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
      const place = await collectionOf(db, request.params.id)
      if (place === undefined || !collectionRights(member, place).read)
        throw httpError(404, 'no such collection')
      const mayBind = place.kind === 'personal' ? place.ownerId === member.id : member.isAdmin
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
        address: row.address,
        branch: row.branch,
        fetchedAt: row.fetched_at,
        details: mayBind
          ? {
              id: row.id,
              folder: row.folder,
              perMember: row.per_member === 1,
              credential:
                row.kind === null || row.name === null
                  ? null
                  : {
                      kind: row.kind === 'ssh' ? ('ssh' as const) : ('token' as const),
                      name: row.name,
                    },
              pushedAt: row.pushed_at,
              calledAt: row.called_at,
              error: row.error,
            }
          : null,
      }
    },
  )

  // Every shared collection's binding, for the administration; a personal collection's are its owner's alone.
  app.get(
    '/api/bindings',
    { schema: { response: { 200: bindingList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      if (!member.isAdmin) throw httpError(403, 'only an administrator lists the bindings')
      const rows = await db
        .selectFrom('git_bindings')
        .innerJoin('collections', 'collections.id', 'git_bindings.collection_id')
        .select([
          'collections.id as collection_id',
          'collections.name',
          'git_bindings.address',
          'git_bindings.branch',
          'git_bindings.folder',
          'git_bindings.fetched_at',
          'git_bindings.error',
        ])
        .where('collections.kind', '=', 'shared')
        .orderBy('collections.name')
        .execute()
      return {
        bindings: rows.map((row) => ({
          collection: { id: row.collection_id, name: row.name },
          address: row.address,
          branch: row.branch,
          folder: row.folder,
          fetchedAt: row.fetched_at,
          error: row.error,
        })),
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
