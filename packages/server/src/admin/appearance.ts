// The system's appearance (interfaces.md `appearance`; FR-G-16, FR-G-19): its accent colours, name and logo, read by
// anyone, a public page's viewer too, without a session; changed by administrators, each change audited (FR-D-09).
// An accent is refused when it fails its contrast on a surface, by the contract's one check; a logo is a PNG, JPEG or
// WebP image of at most 1 MB, its type found from its bytes (decision-22), kept in the data directory.
import { rename, rm, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { accents, appearance, appearanceName } from '@homelab/contract/appearance'
import {
  accentChecks,
  defaultName,
  logoLimit,
  logoTypes,
  type Theme,
} from '@homelab/contract/appearance-rules'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App, type Violation } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import { typeOf } from '../content/file-type.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

type Change = Partial<
  Pick<DB['settings'], 'name' | 'accent_light' | 'accent_dark' | 'logo_type' | 'logo_at'>
>

const tooLarge = () =>
  httpError(413, 'logo too large', 'logo_too_large', [
    { path: 'logo', code: 'too_large', limit: logoLimit },
  ])

export const registerAppearance = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  dataDir: string,
  now: () => Date,
): void => {
  const dir = join(dataDir, 'appearance')
  const logoFile = join(dir, 'logo')
  const stored = async () =>
    db
      .selectFrom('settings')
      .select(['name', 'accent_light', 'accent_dark', 'logo_type', 'logo_at'])
      .executeTakeFirstOrThrow()

  const admin = async (request: FastifyRequest) => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator changes the appearance')
    return member
  }
  const save = async (member: Member, what: 'name' | 'accent' | 'logo', set: Change) =>
    withAudit(
      db,
      async (trx) => trx.updateTable('settings').set(set).execute(),
      () => ({
        actor: { member: member.id },
        action: 'appearance.set',
        target: { kind: 'settings', id: what },
        outcome: 'done',
      }),
      now,
    )
  const done = { 204: z.null(), default: errorResponse }

  app.get(
    '/api/appearance',
    { schema: { response: { 200: appearance, default: errorResponse } } },
    async () => {
      const row = await stored()
      return {
        name: row.name ?? defaultName,
        accent: { light: row.accent_light, dark: row.accent_dark },
        logo:
          row.logo_at === null ? null : `/api/appearance/logo?v=${String(Date.parse(row.logo_at))}`,
      }
    },
  )

  // Served as an attachment's image is, with headers that keep it from running in the product's origin.
  app.get(
    '/api/appearance/logo',
    { schema: { response: { 200: z.unknown().describe('The logo'), default: errorResponse } } },
    async (_request, reply) => {
      const row = await stored()
      if (row.logo_type === null) throw httpError(404, 'no logo')
      reply
        .header('content-type', row.logo_type)
        .header('content-security-policy', "default-src 'none'; sandbox")
        .header('x-content-type-options', 'nosniff')
        .header('cross-origin-resource-policy', 'same-origin')
        .header('cache-control', 'public, no-cache')
      return reply.sendFile('logo', dir, { cacheControl: false, contentType: false, etag: true })
    },
  )

  app.put(
    '/api/appearance/name',
    { schema: { body: appearanceName, response: done } },
    async (request, reply) => {
      const member = await admin(request)
      await save(member, 'name', { name: request.body.name })
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/appearance/accent',
    { schema: { body: accents, response: done } },
    async (request, reply) => {
      const member = await admin(request)
      const failing: Violation[] = []
      for (const theme of ['light', 'dark'] as const satisfies readonly Theme[]) {
        const accent = request.body[theme]
        if (accent !== null)
          for (const check of accentChecks(theme, accent))
            if (check.ratio < check.needs)
              failing.push({
                path: `${theme}.${check.surface}`,
                code: 'contrast',
                limit: check.needs,
                // Rounded down, so a ratio just short of its bound never reads as reaching it.
                measured: Math.floor(check.ratio * 100) / 100,
              })
      }
      if (failing.length > 0)
        throw httpError(400, 'accent contrast too low', 'accent_contrast', failing)
      await save(member, 'accent', {
        accent_light: request.body.light?.toLowerCase() ?? null,
        accent_dark: request.body.dark?.toLowerCase() ?? null,
      })
      return reply.code(204).send(null)
    },
  )

  // The image as the request's body (the octet-stream parser is the attachments'), read whole: it is small.
  app.put('/api/appearance/logo', { schema: { response: done } }, async (request, reply) => {
    const member = await admin(request)
    if (Number(request.headers['content-length'] ?? 0) > logoLimit) throw tooLarge()
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of request.raw as AsyncIterable<Buffer>) {
      size += chunk.length
      if (size > logoLimit) throw tooLarge()
      chunks.push(chunk)
    }
    const bytes = Buffer.concat(chunks)
    const { type } = typeOf(bytes)
    if (!logoTypes.some((each) => each === type))
      throw httpError(415, 'a logo is a PNG, JPEG or WebP image', 'logo_type', [
        { path: 'logo', code: 'type' },
      ])
    await mkdir(dir, { recursive: true })
    const partial = `${logoFile}.partial`
    await writeFile(partial, bytes)
    await rename(partial, logoFile)
    await save(member, 'logo', { logo_type: type, logo_at: now().toISOString() })
    return reply.code(204).send(null)
  })

  app.delete('/api/appearance/logo', { schema: { response: done } }, async (request, reply) => {
    const member = await admin(request)
    await save(member, 'logo', { logo_type: null, logo_at: null })
    await rm(logoFile, { force: true })
    return reply.code(204).send(null)
  })
}
