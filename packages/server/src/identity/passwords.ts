// Local accounts' passwords (FR-A-21, FR-A-22, FR-A-24; decision-29): kept as Argon2id PHC strings from
// `node:crypto`, checked at sign-in in about the same time whether the username exists or not, a pause after 10
// wrong passwords in a row; a member changes their own by giving the current one.
import { argon2, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { errorResponse } from '@homelab/contract/errors'
import { passwordChange, passwordSignIn } from '@homelab/contract/identity'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { Notifier } from '../content/notifications.ts'
import type { DB } from '../storage/database-types.ts'
import { authenticator, newSessionToken, openSession, sessionCookie, signedIn } from './identity.ts'

// OWASP's first configuration (decision-29 point 1).
const memory = 19_456
const passes = 2
const parallelism = 1
const tagLength = 32
const pauseAfter = 10
const pauseMinutes = 15

// The one answer to a wrong username, a wrong password, a disabled or a paused account (FR-A-24).
const refused = () => httpError(401, 'wrong username or password')

const derive = async (password: string, salt: Buffer, m: number, t: number, p: number) =>
  new Promise<Buffer>((resolve, reject) => {
    argon2(
      'argon2id',
      {
        message: password.normalize('NFC'),
        nonce: salt,
        memory: m,
        passes: t,
        parallelism: p,
        tagLength,
      },
      (error, key) => {
        if (error === null) resolve(key)
        else reject(error)
      },
    )
  })

const b64 = (bytes: Buffer): string => bytes.toString('base64').replace(/=+$/, '')

// A password as its PHC string (decision-29 point 2).
export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16)
  const key = await derive(password, salt, memory, passes, parallelism)
  return `$argon2id$v=19$m=${String(memory)},t=${String(passes)},p=${String(parallelism)}$${b64(salt)}$${b64(key)}`
}

const phc = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/

// Whether a password is the one a PHC string keeps, compared in constant time (decision-29 point 3).
export const passwordMatches = async (password: string, stored: string): Promise<boolean> => {
  const [, m, t, p, salt, key] = phc.exec(stored) ?? []
  if (
    m === undefined ||
    t === undefined ||
    p === undefined ||
    salt === undefined ||
    key === undefined
  )
    return false
  const expected = Buffer.from(key, 'base64')
  const derived = await derive(
    password,
    Buffer.from(salt, 'base64'),
    Number(m),
    Number(t),
    Number(p),
  )
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

// A local account, its member made with it: the name and groups given, the password kept as a hash; inside the
// caller's transaction, when it has one.
export const makeAccount = async (
  db: Kysely<DB>,
  account: {
    readonly username: string
    readonly name: string
    readonly groups: readonly string[]
    readonly password: string
    readonly mustChange?: boolean
  },
  at: string = new Date().toISOString(),
): Promise<string> => {
  const id = randomUUID()
  const hash = await hashPassword(account.password)
  await db
    .insertInto('members')
    .values({
      id,
      // Never a provider's subject: an unguessable one of the system's own (FR-A-21).
      subject: `local:${randomUUID()}`,
      display_name: account.name,
      email: null,
      created_at: at,
      last_sign_in_at: at,
      groups: JSON.stringify(account.groups),
    })
    .execute()
  await db
    .insertInto('local_accounts')
    .values({
      member_id: id,
      username: account.username.toLowerCase(),
      password_hash: hash,
      must_change: account.mustChange === true ? 1 : 0,
      created_at: at,
    })
    .execute()
  return id
}

export const registerPasswords = (
  app: App,
  config: Config,
  db: Kysely<DB>,
  now: () => Date,
  secure: boolean,
  notifier: Notifier,
): void => {
  // Checked against for a username that does not exist, so both answers take about the same time (FR-A-24).
  const nobody = hashPassword(randomBytes(16).toString('base64'))

  app.post(
    '/auth/password',
    {
      config: { rateLimit: { max: config.signInLimit, timeWindow: 60_000 } },
      // The password stays out of the request log (decision-29 point 6).
      logLevel: 'warn',
      schema: { body: passwordSignIn, response: { 204: z.null(), default: errorResponse } },
    },
    async (request, reply) => {
      const at = now()
      const account = await db
        .selectFrom('local_accounts')
        .innerJoin('members', 'members.id', 'local_accounts.member_id')
        .select([
          'local_accounts.member_id',
          'local_accounts.password_hash',
          'local_accounts.disabled_at',
          'local_accounts.failures',
          'local_accounts.paused_until',
          'members.groups',
        ])
        .where('local_accounts.username', '=', request.body.username.toLowerCase())
        .executeTakeFirst()
      const right = await passwordMatches(
        request.body.password,
        account?.password_hash ?? (await nobody),
      )
      if (account === undefined || account.disabled_at !== null) throw refused()
      // Paused: refused even with the right password, and the attempt counts for nothing (FR-A-24).
      if (account.paused_until !== null && account.paused_until > at.toISOString()) throw refused()
      if (!right) {
        const failures = account.failures + 1
        const paused = failures >= pauseAfter
        await db
          .updateTable('local_accounts')
          .set(
            paused
              ? {
                  failures: 0,
                  paused_until: new Date(at.getTime() + pauseMinutes * 60_000).toISOString(),
                }
              : { failures },
          )
          .where('member_id', '=', account.member_id)
          .execute()
        // The administrators told (FR-A-24).
        if (paused) {
          const administrators = await sql<{ id: string }>`
            select distinct members.id as id from members, json_each(members.groups)
            where json_each.value = ${config.adminGroup}`.execute(db)
          await notifier.send(
            'account-paused',
            { kind: 'member', id: account.member_id },
            null,
            null,
            administrators.rows.map((row) => row.id),
          )
        }
        throw refused()
      }
      const groups: unknown = JSON.parse(account.groups)
      const token = newSessionToken()
      await withAudit(
        db,
        async (trx) => {
          await trx
            .updateTable('local_accounts')
            .set({ failures: 0, paused_until: null })
            .where('member_id', '=', account.member_id)
            .execute()
          await trx
            .updateTable('members')
            .set({ last_sign_in_at: at.toISOString() })
            .where('id', '=', account.member_id)
            .execute()
          await openSession(
            trx,
            config,
            token,
            account.member_id,
            Array.isArray(groups) ? groups.filter((group) => typeof group === 'string') : [],
            at.getTime(),
          )
          return account.member_id
        },
        signedIn,
        now,
      )
      reply.setCookie(sessionCookie, token, { path: '/', httpOnly: true, secure, sameSite: 'lax' })
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/me/password',
    {
      logLevel: 'warn',
      schema: { body: passwordChange, response: { 204: z.null(), default: errorResponse } },
    },
    async (request, reply) => {
      const member = await authenticator(db, config, now)(request)
      const account = await db
        .selectFrom('local_accounts')
        .select('password_hash')
        .where('member_id', '=', member.id)
        .executeTakeFirst()
      if (account === undefined) throw httpError(404, 'no local account')
      if (!(await passwordMatches(request.body.current, account.password_hash)))
        throw httpError(403, 'the current password is not right')
      const hash = await hashPassword(request.body.password)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('local_accounts')
            .set({ password_hash: hash, must_change: 0 })
            .where('member_id', '=', member.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'account.password',
          target: { kind: 'member', id: member.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
