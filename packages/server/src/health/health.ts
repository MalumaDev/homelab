// Liveness and readiness for monitors and the reverse proxy; no personal data (NFR-041, decision-8 point 4).
import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { FastifyInstance } from 'fastify'
import type { Config } from '../config/config.ts'

type Check = 'ok' | 'failing'

const passes = async (probe: Promise<unknown>): Promise<Check> => {
  try {
    await probe
    return 'ok'
  } catch {
    return 'failing'
  }
}

const writable = async (dir: string): Promise<void> => {
  const probe = join(dir, '.health-probe')
  await writeFile(probe, '')
  await rm(probe)
}

const discoveryAnswers = async (issuer: URL): Promise<void> => {
  const discovery = `${issuer.href.replace(/\/$/, '')}/.well-known/openid-configuration`
  const response = await fetch(discovery, { signal: AbortSignal.timeout(2000) })
  if (!response.ok) throw new Error(`discovery answered ${response.status}`)
}

export const registerHealth = (app: FastifyInstance, config: Config): void => {
  app.get('/health/live', () => ({ status: 'live' }))

  app.get('/health/ready', async (_request, reply) => {
    const checks = {
      dataDirectory: await passes(writable(config.dataDir)),
      identityProvider: await passes(discoveryAnswers(config.oidc.issuer)),
    }
    const ready = Object.values(checks).every((check) => check === 'ok')
    return reply.code(ready ? 200 : 503).send({ status: ready ? 'ready' : 'unavailable', checks })
  })
}
