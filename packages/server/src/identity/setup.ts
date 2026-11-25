// The first administrator, made at the first start (FR-A-23): while local accounts are on and no administrator
// exists, the server writes a one-time code to its log at each start; whoever gives it makes the first local
// account, in the administrator group, and is signed in. Once an administrator exists, by either way, the page
// and the code no longer work. The code is the one secret meant for the log: only who reads the server's log can
// take the installation.
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { firstAdministrator, setupNeeded } from '@homelab/contract/identity'
import { errorResponse } from '@homelab/contract/errors'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { DB } from '../storage/database-types.ts'
import { newSessionToken, openSession, sessionCookie } from './identity.ts'
import { makeAccount } from './passwords.ts'

export const registerSetup = (
  app: App,
  config: Config,
  db: Kysely<DB>,
  now: () => Date,
  secure: boolean,
): void => {
  const administratorExists = async (): Promise<boolean> =>
    (
      await sql<{ id: string }>`select members.id as id from members, json_each(members.groups)
        where json_each.value = ${config.adminGroup} limit 1`.execute(db)
    ).rows.length > 0
  let code: string | undefined

  app.addHook('onReady', async () => {
    if (await administratorExists()) return
    code = randomBytes(12).toString('base64url')
    app.log.warn(
      `No administrator yet: make the first administrator at /setup with the code ${code}`,
    )
  })

  app.get(
    '/auth/setup',
    { schema: { response: { 200: setupNeeded, default: errorResponse } } },
    async () => ({ needed: code !== undefined && !(await administratorExists()) }),
  )

  app.post(
    '/auth/setup',
    {
      config: { rateLimit: { max: config.signInLimit, timeWindow: 60_000 } },
      logLevel: 'warn',
      schema: { body: firstAdministrator, response: { 204: z.null(), default: errorResponse } },
    },
    async (request, reply) => {
      if (code === undefined || (await administratorExists())) {
        code = undefined
        throw httpError(404, 'an administrator exists')
      }
      const given = Buffer.from(request.body.code)
      const expected = Buffer.from(code)
      if (given.length !== expected.length || !timingSafeEqual(given, expected))
        throw httpError(403, 'not the code from the log')
      code = undefined
      const at = now()
      const token = newSessionToken()
      await withAudit(
        db,
        async (trx) => {
          const id = await makeAccount(
            trx,
            { ...request.body, groups: [config.adminGroup] },
            at.toISOString(),
          )
          await openSession(trx, config, token, id, [config.adminGroup], at.getTime())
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
      reply.setCookie(sessionCookie, token, { path: '/', httpOnly: true, secure, sameSite: 'lax' })
      return reply.code(204).send(null)
    },
  )
}
