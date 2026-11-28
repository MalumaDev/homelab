// Local mode, the server as the desktop app runs it (FR-G-23 to FR-G-25, decision-31): one person, its only member
// and administrator, signed in by the secret the app gives its window at each launch; what only a team needs
// refused; what this installation offers told to the interface.
import { randomUUID } from 'node:crypto'
import { userInfo } from 'node:os'
import { collectionMove } from '@homelab/contract/content'
import { capabilities } from '@homelab/contract/identity'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { collectionOf } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { actorOf, withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { GitState } from '../git/git-store.ts'
import type { DB } from '../storage/database-types.ts'
import type { Member } from './identity.ts'

// The cookie the app sets on its window's own storage, holding this launch's secret, and the member it signs in.
export const desktopCookie = 'homelab_desktop'
export const desktopSubject = 'desktop'

// Groups, roles for others, public links, invitations, access requests, the members' administration, emergency
// access, and signing in or out: nothing for one person alone (AC-G-23-2).
const forATeam =
  /^\/(api\/(directory|shares|public\/shares|invitations|admin\/(members|accounts|personal-collections|sharing-requests))|api\/collections\/:id\/(roles|invitations|leave|sharing-request)|api\/documents\/:id\/(permissions|share|access-requests)|api\/me\/password|auth\/(login|callback|setup|password|logout))(\/|$)/

const notHere = () => httpError(403, 'not for one person alone', 'not-in-local-mode')

export const registerDesktop = (
  app: App,
  config: Config,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  gitState: () => GitState | Promise<GitState>,
  now: () => Date,
): void => {
  // What the interface shows depends on it (FR-G-23): local mode, and whether git collections can be made.
  app.get(
    '/api/capabilities',
    { schema: { response: { 200: capabilities, default: errorResponse } } },
    async (request, _reply) => {
      await authenticate(request)
      return { local: config.desktop, git: await gitState() }
    },
  )
  if (!config.desktop) return

  // The person, made at the first start; the name their computer knows them by, theirs to change.
  app.addHook('onReady', async () => {
    const exists = await db
      .selectFrom('members')
      .select('id')
      .where('subject', '=', desktopSubject)
      .executeTakeFirst()
    if (exists !== undefined) return
    const at = now().toISOString()
    await withAudit(
      db,
      async (trx) => {
        const id = randomUUID()
        await trx
          .insertInto('members')
          .values({
            id,
            subject: desktopSubject,
            display_name: userInfo().username,
            created_at: at,
            last_sign_in_at: at,
            groups: JSON.stringify([config.adminGroup]),
          })
          .execute()
        return id
      },
      (id) => ({
        actor: { member: id },
        action: 'account.create',
        target: { kind: 'member', id },
        outcome: 'done',
      }),
      now,
    )
  })

  app.addHook('onRequest', (request, _reply, done) => {
    done(forATeam.test(request.routeOptions.url ?? '') ? notHere() : undefined)
  })

  // A local collection moved onto a server, which the app has just imported there (FR-G-27): archived here, so
  // read-only, with the address it went to; once only.
  app.put(
    '/api/collections/:id/moved',
    {
      schema: {
        params: z.object({ id: z.string() }),
        body: collectionMove,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const place = await collectionOf(db, request.params.id)
      const rights = place === undefined ? undefined : collectionRights(member, place)
      if (place === undefined || rights?.read !== true) throw httpError(404, 'no such collection')
      const row = await db
        .selectFrom('collections')
        .select(['moved_to', 'archived_at'])
        .where('id', '=', request.params.id)
        .executeTakeFirstOrThrow()
      if (row.moved_to !== null || row.archived_at !== null)
        throw httpError(409, 'the collection was moved or archived already')
      if (!rights.administer) throw httpError(403, 'only who administers a collection moves it')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('collections')
            .set({ archived_at: now().toISOString(), moved_to: request.body.to })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: actorOf(member),
          action: 'collection.move',
          target: { kind: 'collection', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
  // A shared collection's roles name others.
  app.addHook('preHandler', (request, _reply, done) => {
    const roles: unknown =
      request.routeOptions.url === '/api/collections' && typeof request.body === 'object'
        ? Reflect.get(request.body ?? {}, 'roles')
        : undefined
    done(Array.isArray(roles) && roles.length > 0 ? notHere() : undefined)
  })
}
