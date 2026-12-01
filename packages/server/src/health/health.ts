// Liveness and readiness for monitors and the reverse proxy; no personal data (NFR-041, decision-8 point 4).
import { randomUUID } from 'node:crypto'
import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorResponse } from '@homelab/contract/errors'
import { sql, type Kysely } from 'kysely'
import type { DB } from '../storage/database-types.ts'
import { z } from 'zod'
import type { App } from '../app.ts'
import type { Config } from '../config/config.ts'

const check = z.enum(['ok', 'failing'])
type Check = z.infer<typeof check>

const readiness = z.object({
  status: z.enum(['ready', 'unavailable']),
  // The provider only where sign-in goes through one (FR-A-02).
  checks: z.object({ database: check, dataDirectory: check, identityProvider: check.optional() }),
})

const passes = async (probe: Promise<unknown>): Promise<Check> => {
  try {
    await probe
    return 'ok'
  } catch {
    return 'failing'
  }
}

const writable = async (dir: string): Promise<void> => {
  // A name of its own: probes asked at once (a container's health check beside a monitor) each remove only theirs,
  // which one shared name made fail (`ENOENT`, seen in the image, S10 step 8).
  const probe = join(dir, `.health-probe-${randomUUID()}`)
  await writeFile(probe, '')
  await rm(probe)
}

const discoveryAnswers = async (issuer: URL): Promise<void> => {
  const discovery = `${issuer.href.replace(/\/$/, '')}/.well-known/openid-configuration`
  const response = await fetch(discovery, { signal: AbortSignal.timeout(2000) })
  if (!response.ok) throw new Error(`discovery answered ${response.status}`)
}

export const registerHealth = (app: App, config: Config, db: Kysely<DB>): void => {
  app.get(
    '/health/live',
    {
      schema: {
        response: { 200: z.object({ status: z.literal('live') }), default: errorResponse },
      },
    },
    () => ({ status: 'live' as const }),
  )

  const responses = { 200: readiness, 503: readiness, default: errorResponse }
  app.get('/health/ready', { schema: { response: responses } }, async (_request, reply) => {
    const checks = {
      database: await passes(sql`select 1`.execute(db)),
      dataDirectory: await passes(writable(config.dataDir)),
      ...(config.oidc === undefined
        ? {}
        : { identityProvider: await passes(discoveryAnswers(config.oidc.issuer)) }),
    }
    const ready = Object.values(checks).every((result) => result === 'ok')
    return reply
      .code(ready ? 200 : 503)
      .send({ status: ready ? 'ready' : 'unavailable', checks } as const)
  })
}
