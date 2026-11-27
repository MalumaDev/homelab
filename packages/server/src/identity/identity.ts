// Sign-in through the team's OIDC provider, members and sessions (components.md `identity`; decision-5;
// FR-A-01 to FR-A-06).
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { errorResponse } from '@homelab/contract/errors'
import {
  density as densities,
  densityChoice,
  directory,
  directoryQuery,
  language as languages,
  languageChoice,
  theme as themes,
  themeChoice,
  titles as titleChoices,
  titlesChoice,
  me,
  signInWays,
  type Density,
  type Language,
  type Theme,
  type Titles,
} from '@homelab/contract/identity'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import * as oidc from 'openid-client'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { Notifier } from '../content/notifications.ts'
import type { DB } from '../storage/database-types.ts'
import { desktopCookie, desktopSubject } from './desktop.ts'
import { registerPasswords } from './passwords.ts'
import { registerSetup } from './setup.ts'

export const sessionCookie = 'homelab_session'
const signInCookie = 'homelab_sign_in'
const redirect = z.null().describe('A redirect; the Location header names the target')

// The groups a member last signed in with, as `members.groups` keeps them (FR-E-06).
export const storedGroups = (json: string): string[] => {
  const parsed: unknown = JSON.parse(json)
  return Array.isArray(parsed)
    ? parsed.filter((each): each is string => typeof each === 'string')
    : []
}

const hash = (token: string): string => createHash('sha256').update(token).digest('hex')

export interface Member {
  readonly id: string
  readonly name: string
  readonly email: string | null
  readonly isAdmin: boolean
  readonly groups: readonly string[]
  // The personal collections an administrator reads through emergency access, while it lasts (FR-A-20).
  readonly emergency?: readonly string[]
  // A local account's temporary password, to change before anything else (FR-A-22).
  readonly mustChangePassword: boolean
  // A local account's member, with a password of the system's (FR-A-22).
  readonly hasPassword: boolean
  readonly language: Language
  readonly theme: Theme
  readonly titles: Titles
  readonly density: Density
  // A request made by an agent with a personal token: the token, its name and whether it also writes (FR-G-09,
  // FR-G-10).
  readonly agent?: {
    readonly id: string
    readonly name: string
    readonly writes: boolean
    // Whether what it writes may mention members (FR-G-22).
    readonly mentions: boolean
  }
}

// The personal collections an administrator reads through emergency access now (FR-A-20).
export const emergencyOf = async (
  db: Kysely<DB>,
  memberId: string,
  now: () => Date,
): Promise<string[]> => {
  const rows = await db
    .selectFrom('emergency_access')
    .select('collection_id')
    .where('member_id', '=', memberId)
    .where('ends_at', '>', now().toISOString())
    .execute()
  return rows.map((each) => each.collection_id)
}

// The member of the request's session, or undefined.
export const memberOf = async (
  db: Kysely<DB>,
  config: Config,
  request: FastifyRequest,
  now: () => Date,
): Promise<Member | undefined> => {
  // In the desktop app, the window with this launch's secret is its one person, and no one else is (FR-G-24).
  if (config.desktop) {
    const given = Buffer.from(request.cookies[desktopCookie] ?? '')
    const secret = Buffer.from(config.desktopSecret)
    if (given.length !== secret.length || !timingSafeEqual(given, secret)) return undefined
    const person = await memberRows(db)
      .select('members.groups')
      .where('members.subject', '=', desktopSubject)
      .executeTakeFirst()
    return person === undefined ? undefined : asMember(db, config, person, now)
  }
  const token = request.cookies[sessionCookie]
  if (token === undefined || token === '') return undefined
  const row = await memberRows(db)
    .innerJoin('sessions', 'sessions.member_id', 'members.id')
    .select('sessions.groups')
    .where('sessions.token_hash', '=', hash(token))
    // A session past its time is no session (FR-A-04).
    .where('sessions.expires_at', '>', now().toISOString())
    .executeTakeFirst()
  return row === undefined ? undefined : asMember(db, config, row, now)
}

// Members as a session or a token finds them, with their local account if any.
const memberRows = (db: Kysely<DB>) =>
  db
    .selectFrom('members')
    .leftJoin('local_accounts', 'local_accounts.member_id', 'members.id')
    .select([
      'local_accounts.must_change',
      'local_accounts.disabled_at',
      'members.id',
      'members.display_name',
      'members.email',
      'members.language',
      'members.theme',
      'members.titles',
      'members.density',
    ])

const asMember = async (
  db: Kysely<DB>,
  config: Config,
  row: {
    readonly must_change: number | null
    readonly disabled_at: string | null
    readonly id: string
    readonly display_name: string
    readonly email: string | null
    readonly language: string | null
    readonly theme: string | null
    readonly titles: string | null
    readonly density: string | null
    readonly groups: string
  },
  now: () => Date,
): Promise<Member | undefined> => {
  // A disabled local account has no session, and its tokens no use (FR-A-21).
  if (row.disabled_at !== null) return undefined
  const groups: unknown = JSON.parse(row.groups)
  const isAdmin = Array.isArray(groups) && groups.includes(config.adminGroup)
  return {
    id: row.id,
    name: row.display_name,
    email: row.email,
    isAdmin,
    emergency: isAdmin ? await emergencyOf(db, row.id, now) : [],
    mustChangePassword: row.must_change === 1,
    hasPassword: row.must_change !== null,
    groups: Array.isArray(groups)
      ? groups.filter((group): group is string => typeof group === 'string')
      : [],
    language: languages.safeParse(row.language).data ?? 'en',
    theme: themes.safeParse(row.theme).data ?? 'device',
    titles: titleChoices.safeParse(row.titles).data ?? 'cut',
    density: densities.safeParse(row.density).data ?? 'comfortable',
  }
}

// Only an address inside the system is a place to return to; anything else is the home page (FR-A-04).
const returnAddress = (asked: string | undefined, publicUrl: URL): string => {
  if (
    asked === undefined ||
    !asked.startsWith('/') ||
    asked.startsWith('//') ||
    asked.includes('\\')
  ) {
    return '/'
  }
  const target = new URL(asked, publicUrl)
  return target.origin === publicUrl.origin
    ? `${target.pathname}${target.search}${target.hash}`
    : '/'
}

const changing = new Set(['GET /api/me', 'PUT /api/me/password'])

// Each token's requests in the current minute, its reads and its changes apart (NFR-012): the seconds to wait once
// over the limit, else nothing.
// ponytail: counted in this process's memory; in the database when NFR-004 needs a second process.
const windows = new Map<string, { readonly until: number; count: number }>()
const counted = (key: string, limit: number, at: number): number | undefined => {
  const window = windows.get(key)
  if (window === undefined || window.until <= at) {
    windows.set(key, { until: at + 60_000, count: 1 })
    return undefined
  }
  window.count += 1
  return window.count > limit ? Math.ceil((window.until - at) / 1000) : undefined
}

// The agent of a request with a personal token (`Authorization: Bearer`), with the member it acts for and the
// groups that member last signed in with; its use recorded (FR-G-08 to FR-G-10). Refused when unknown, revoked or
// past its date; where agents are not let in (a route's `agents`, decision-7), and when it only reads, anything
// but reading.
const agentOf = async (
  db: Kysely<DB>,
  config: Config,
  request: FastifyRequest,
  token: string,
  now: () => Date,
): Promise<Member> => {
  const row = await memberRows(db)
    .innerJoin('mcp_tokens', 'mcp_tokens.member_id', 'members.id')
    .select([
      'members.groups',
      'mcp_tokens.id as token_id',
      'mcp_tokens.name as token_name',
      'mcp_tokens.access',
      'mcp_tokens.mentions',
      'mcp_tokens.expires_at',
    ])
    .where('mcp_tokens.token_hash', '=', hash(token))
    .where('mcp_tokens.revoked_at', 'is', null)
    .executeTakeFirst()
  const at = now().toISOString()
  const member = row === undefined ? undefined : await asMember(db, config, row, now)
  if (row === undefined || member === undefined) throw httpError(401, 'unknown or revoked token')
  if (row.expires_at !== null && row.expires_at <= at)
    throw httpError(401, 'the token expired; its member makes a new one', 'token-expired')
  await db
    .updateTable('mcp_tokens')
    .set({ last_used_at: at })
    .where('id', '=', row.token_id)
    .execute()
  const writes = row.access === 'write'
  const mcp = request.routeOptions.config.mcp === true
  const reads = ['GET', 'HEAD'].includes(request.method)
  if (!writes && !reads && !mcp)
    throw httpError(
      403,
      'the token only reads; its member makes one that writes',
      'token-reads-only',
    )
  // Their member's temporary password stops their agents too, until it is changed (FR-A-22).
  if (member.mustChangePassword)
    throw httpError(403, 'the temporary password must be changed first', 'password-change-required')
  if (request.routeOptions.config.agents !== true)
    throw httpError(403, 'agents are not let in here', 'not-for-agents')
  const wait = mcp
    ? undefined
    : counted(
        `${reads ? 'read' : 'change'}:${row.token_id}`,
        reads ? config.agentReadRate : config.agentChangeRate,
        now().getTime(),
      )
  if (wait !== undefined)
    throw httpError(429, 'too many requests for this token', 'rate-limited', [
      { path: '', code: 'wait', measured: wait },
    ])
  return {
    ...member,
    agent: { id: row.token_id, name: row.token_name, writes, mentions: row.mentions === 1 },
  }
}

// The member of the request, or a 401 (the API's own check; pages are guarded in app.ts).
export const authenticator =
  (db: Kysely<DB>, config: Config, now: () => Date) =>
  async (request: FastifyRequest): Promise<Member> => {
    const bearer = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1]
    if (bearer !== undefined) return agentOf(db, config, request, bearer, now)
    const member = await memberOf(db, config, request, now)
    if (member === undefined) throw httpError(401, 'no session')
    // A temporary password: nothing but reading who one is and changing it (FR-A-22).
    if (
      member.mustChangePassword &&
      !changing.has(`${request.method} ${request.routeOptions.url ?? ''}`)
    )
      throw httpError(
        403,
        'the temporary password must be changed first',
        'password-change-required',
      )
    return member
  }

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined

export const registerIdentity = (
  app: App,
  config: Config,
  db: Kysely<DB>,
  now: () => Date,
  notifier: Notifier,
): void => {
  const secure = config.publicUrl.protocol === 'https:'
  // A local account's password (FR-A-21, FR-A-22, FR-A-24).
  if (config.localAccounts) {
    registerPasswords(app, config, db, now, secure, notifier)
    registerSetup(app, config, db, now, secure)
  }
  // The provider's routes only where sign-in goes through one (FR-A-02).
  const settings = config.oidc
  if (settings !== undefined) registerProvider(app, config, settings, db, now, secure)
  app.get(
    '/auth/ways',
    { schema: { response: { 200: signInWays, default: errorResponse } } },
    () => ({ provider: settings !== undefined, password: config.localAccounts }),
  )

  app.get(
    '/api/me',
    { schema: { response: { 200: me, default: errorResponse } } },
    async (request, _reply) => authenticator(db, config, now)(request),
  )

  // A preference of the member's own, not a change the audit records (FR-D-07).
  app.put(
    '/api/me/language',
    { schema: { body: languageChoice, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticator(db, config, now)(request)
      await db
        .updateTable('members')
        .set({ language: request.body.language })
        .where('id', '=', member.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  // A preference of the member's own, like the language (FR-F-12).
  app.put(
    '/api/me/theme',
    { schema: { body: themeChoice, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticator(db, config, now)(request)
      await db
        .updateTable('members')
        .set({ theme: request.body.theme })
        .where('id', '=', member.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  // A preference of the member's own, like the theme (FR-F-11).
  app.put(
    '/api/me/titles',
    { schema: { body: titlesChoice, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticator(db, config, now)(request)
      await db
        .updateTable('members')
        .set({ titles: request.body.titles })
        .where('id', '=', member.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  // A preference of the member's own, like the long titles (FR-F-10).
  app.put(
    '/api/me/density',
    { schema: { body: densityChoice, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticator(db, config, now)(request)
      await db
        .updateTable('members')
        .set({ density: request.body.density })
        .where('id', '=', member.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  // Members by name or e-mail address, and the groups members signed in with, for naming who gets a role
  // (FR-A-07; e-mail addresses shown, owner, 2026-10-07).
  app.get(
    '/api/directory',
    {
      schema: {
        querystring: directoryQuery,
        response: { 200: directory, default: errorResponse },
      },
    },
    async (request, _reply) => {
      await authenticator(db, config, now)(request)
      const q = request.query.q.toLowerCase()
      const members = await db
        .selectFrom('members')
        .select(['id', 'display_name as name', 'email'])
        .where(
          sql<boolean>`instr(lower(display_name), ${q}) > 0 or instr(lower(coalesce(email, '')), ${q}) > 0`,
        )
        .orderBy('display_name')
        .limit(20)
        .execute()
      const groups = await sql<{ name: string }>`
        select distinct value as name from sessions, json_each(sessions.groups)
        where json_each.type = 'text' and instr(lower(value), ${q}) > 0
        order by value limit 20`.execute(db)
      return { members, groups: groups.rows.map((row) => row.name) }
    },
  )

  // Ends the session here only; the provider's own session stays, as is common (FR-A-05).
  app.post(
    '/auth/logout',
    { schema: { response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const token = request.cookies[sessionCookie] ?? ''
      const member = await memberOf(db, config, request, now)
      // With no live session there is nothing to end and nothing to record.
      if (member !== undefined) {
        await withAudit(
          db,
          async (trx) => trx.deleteFrom('sessions').where('token_hash', '=', hash(token)).execute(),
          () => ({
            actor: { member: member.id },
            action: 'member.sign-out',
            target: { kind: 'member', id: member.id },
            outcome: 'done',
          }),
          now,
        )
      }
      reply.clearCookie(sessionCookie, { path: '/', httpOnly: true, secure, sameSite: 'lax' })
      return reply.code(204).send(null)
    },
  )
}

// A session's cookie value: random, only its SHA-256 kept (NFR-014).
export const newSessionToken = (): string => randomBytes(32).toString('base64url')

// A session opened for a member with the groups they signed in with, for the configured time (FR-A-04).
export const openSession = async (
  trx: Kysely<DB>,
  config: Pick<Config, 'sessionHours'>,
  token: string,
  memberId: string,
  groups: readonly string[],
  at: number,
): Promise<void> => {
  await trx
    .insertInto('sessions')
    .values({
      token_hash: hash(token),
      member_id: memberId,
      groups: JSON.stringify(groups),
      created_at: new Date(at).toISOString(),
      expires_at: new Date(at + config.sessionHours * 3_600_000).toISOString(),
    })
    .execute()
}

// The audit entry of a sign-in, by either way (FR-D-08).
export const signedIn = (id: string) =>
  ({
    actor: { member: id },
    action: 'member.sign-in',
    target: { kind: 'member', id },
    outcome: 'done',
  }) as const

// Sign-in through the team's OIDC provider, with the authorisation code flow and PKCE (FR-A-01, decision-5).
const registerProvider = (
  app: App,
  config: Config,
  settings: NonNullable<Config['oidc']>,
  db: Kysely<DB>,
  now: () => Date,
  secure: boolean,
): void => {
  const redirectUri = new URL('/auth/callback', config.publicUrl).href
  let discovered: Promise<oidc.Configuration> | undefined
  // Discovery at first use, so the server starts while the provider is down (readiness reports it).
  const provider = async (): Promise<oidc.Configuration> => {
    discovered ??= oidc
      .discovery(
        settings.issuer,
        settings.clientId,
        settings.clientSecret,
        undefined,
        settings.issuer.protocol === 'http:'
          ? // Plain HTTP only for a provider on this machine; the configuration refuses any other.
            // oxlint-disable-next-line typescript/no-deprecated -- marked deprecated only to stand out (openid-client)
            { execute: [oidc.allowInsecureRequests] }
          : {},
      )
      .catch((error: unknown) => {
        discovered = undefined
        throw error
      })
    return discovered
  }

  app.get(
    '/auth/login',
    {
      config: { rateLimit: { max: config.signInLimit, timeWindow: 60_000 } },
      schema: {
        // `prompt=login` after a sign-out: the provider's session lives on (FR-A-05), so it is asked
        // to show its login rather than sign the same person in again unseen.
        querystring: z.object({
          returnTo: z.string().optional(),
          prompt: z.literal('login').optional(),
        }),
        response: { 302: redirect, default: errorResponse },
      },
    },
    async (request, reply) => {
      const verifier = oidc.randomPKCECodeVerifier()
      const state = oidc.randomState()
      const nonce = oidc.randomNonce()
      await db
        .insertInto('sign_ins')
        .values({
          state,
          code_verifier: verifier,
          nonce,
          return_to: returnAddress(request.query.returnTo, config.publicUrl),
          created_at: now().toISOString(),
        })
        .execute()
      const target = oidc.buildAuthorizationUrl(await provider(), {
        redirect_uri: redirectUri,
        scope: settings.scopes,
        code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        code_challenge_method: 'S256',
        state,
        nonce,
        ...(request.query.prompt === undefined ? {} : { prompt: request.query.prompt }),
      })
      // Binds the sign-in to this browser: the callback must come back with the same state.
      reply.setCookie(signInCookie, state, {
        path: '/auth',
        httpOnly: true,
        secure,
        sameSite: 'lax',
        maxAge: 600,
      })
      return reply.redirect(target.href)
    },
  )

  app.get(
    '/auth/callback',
    { schema: { response: { 302: redirect, default: errorResponse } } },
    async (request, reply) => {
      const state = request.cookies[signInCookie] ?? ''
      const pending = await db
        .deleteFrom('sign_ins')
        .where('state', '=', state)
        .returningAll()
        .executeTakeFirst()
      reply.clearCookie(signInCookie, { path: '/auth' })
      if (pending === undefined) throw httpError(400, 'no sign-in in progress in this browser')
      const tokens = await oidc.authorizationCodeGrant(
        await provider(),
        new URL(request.url, config.publicUrl),
        {
          pkceCodeVerifier: pending.code_verifier,
          expectedState: state,
          expectedNonce: pending.nonce,
        },
      )
      const claims = tokens.claims()
      if (claims === undefined) throw httpError(400, 'the provider sent no ID token')
      const subject = claims.sub
      const email = text(claims['email']) ?? null
      const name = text(claims['name']) ?? text(claims['preferred_username']) ?? email ?? subject
      const groupsClaim: unknown = claims[settings.groupsClaim]
      const groups = Array.isArray(groupsClaim)
        ? groupsClaim.filter((group) => typeof group === 'string')
        : []
      const token = newSessionToken()
      const signedInAt = now()
      const memberId = await withAudit(
        db,
        async (trx) => {
          const member = await trx
            .insertInto('members')
            .values({
              id: randomUUID(),
              subject,
              display_name: name,
              email,
              created_at: signedInAt.toISOString(),
              last_sign_in_at: signedInAt.toISOString(),
              // Kept past the session, for a group's mention (FR-E-06).
              groups: JSON.stringify(groups),
            })
            .onConflict((conflict) =>
              conflict.column('subject').doUpdateSet({
                display_name: name,
                email,
                last_sign_in_at: signedInAt.toISOString(),
                groups: JSON.stringify(groups),
              }),
            )
            .returning('id')
            .executeTakeFirstOrThrow()
          await openSession(trx, config, token, member.id, groups, signedInAt.getTime())
          return member.id
        },
        signedIn,
        now,
      )
      request.log.info({ member: memberId }, 'signed in')
      reply.setCookie(sessionCookie, token, { path: '/', httpOnly: true, secure, sameSite: 'lax' })
      return reply.redirect(pending.return_to)
    },
  )
}
