// Attachments (components.md `content`; FR-C-10, FR-C-11, NFR-012, NFR-013; decision-22): an editor uploads a
// file as the request's body, streamed to the data directory with a byte limit; its type is found from its first
// bytes; it is served after the read check, with headers that keep it from running in the product's origin.
// A file lives while any document's text or version refers to it; one referred to by none is swept a day after
// its upload. Audited (FR-D-09).
import { randomBytes, randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, open, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { attachment, attachmentName, coverChoice } from '@homelab/contract/attachments'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyReply, FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import { z } from 'zod'
import { documentAt, placeOf } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { isRaster, typeOf } from './file-type.ts'

const byId = z.object({ id: z.string() })
const unused = 24 * 60 * 60_000

// The documents named refer to these attachments, by their text or a version: kept, never removed but with the
// document, so that restoring a version never loses its files.
export const referTo = async (
  db: Kysely<DB> | Transaction<DB>,
  documentId: string,
  ids: readonly string[],
): Promise<void> => {
  if (ids.length === 0) return
  const known = await db.selectFrom('attachments').select('id').where('id', 'in', ids).execute()
  if (known.length === 0) return
  await db
    .insertInto('attachment_refs')
    .values(known.map((row) => ({ attachment_id: row.id, document_id: documentId })))
    .onConflict((conflict) => conflict.doNothing())
    .execute()
}

// The files no document refers to, a day after their upload, gone with their rows.
export const sweepAttachments = async (
  db: Kysely<DB>,
  dir: string,
  now: number,
): Promise<number> => {
  const gone = await db
    .selectFrom('attachments')
    .select('id')
    .where('created_at', '<', new Date(now - unused).toISOString())
    .where((w) =>
      w.not(
        w.exists(
          w
            .selectFrom('attachment_refs')
            .select('attachment_id')
            .whereRef('attachment_id', '=', 'attachments.id'),
        ),
      ),
    )
    .execute()
  for (const { id } of gone) {
    await rm(join(dir, id), { force: true })
    await db.deleteFrom('attachments').where('id', '=', id).execute()
  }
  return gone.length
}

// Its first bytes, to find its type.
const head = async (file: string): Promise<Uint8Array> => {
  const handle = await open(file, 'r')
  try {
    const bytes = new Uint8Array(1024)
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0)
    return bytes.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
}

// RFC 6266: a plain name for older readers, the exact one beside it.
export const disposition = (how: 'inline' | 'attachment', name: string): string =>
  `${how}; filename="${name.replaceAll(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`

export const registerAttachments = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  config: Pick<Config, 'dataDir' | 'attachmentLimit' | 'uploadRate'>,
  now: () => Date,
): void => {
  const dir = join(config.dataDir, 'attachments')

  // The file as the request's body (decision-22 point 1): read as it arrives, never parsed into memory.
  app.addContentTypeParser('application/octet-stream', (_request, payload, done) => {
    done(null, payload)
  })

  // Served with headers that keep it from running in the product's origin (decision-22 point 3).
  const serve = async (
    reply: FastifyReply,
    row: Readonly<{ id: string; name: string; type: string; kind: string }>,
  ) => {
    const svg = row.type === 'image/svg+xml'
    const shown = row.kind === 'image' && !svg
    reply
      .header('content-type', row.type)
      .header('content-disposition', disposition(shown ? 'inline' : 'attachment', row.name))
      .header(
        'content-security-policy',
        svg
          ? "default-src 'none'; style-src 'unsafe-inline'; sandbox"
          : "default-src 'none'; sandbox",
      )
      .header('x-content-type-options', 'nosniff')
      .header('cross-origin-resource-policy', 'same-origin')
      .header('cache-control', row.kind === 'image' ? 'private, no-cache' : 'private, no-store')
    return reply.sendFile(row.id, dir, {
      cacheControl: false,
      contentType: false,
      lastModified: true,
      etag: true,
    })
  }

  // A member may read an attachment who may read a document that holds it or refers to it (FR-C-11).
  const readable = async (member: Member, id: string) => {
    const row = await db
      .selectFrom('attachments')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst()
    if (row === undefined) return undefined
    const refs = await db
      .selectFrom('attachment_refs')
      .select('document_id')
      .where('attachment_id', '=', id)
      .execute()
    const documents = new Set([
      ...(row.document_id === null ? [] : [row.document_id]),
      ...refs.map((ref) => ref.document_id),
    ])
    for (const documentId of documents) {
      if ((await documentAt(db, member, documentId)) !== undefined) return row
    }
    return undefined
  }

  app.put(
    '/api/documents/:id/attachments',
    {
      schema: {
        params: byId,
        querystring: attachmentName,
        response: { 200: attachment, default: errorResponse },
      },
      config: { rateLimit: { max: config.uploadRate, timeWindow: 60_000 } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit || found.located.status === 'trashed')
        throw httpError(403, 'only an editor attaches files')
      const tooLarge = () =>
        httpError(413, 'attachment too large', 'attachment_too_large', [
          { path: 'attachment', code: 'too_large', limit: config.attachmentLimit },
        ])
      if (Number(request.headers['content-length'] ?? 0) > config.attachmentLimit) throw tooLarge()
      await mkdir(dir, { recursive: true })
      const id = randomUUID()
      const partial = join(dir, `upload-${randomBytes(8).toString('hex')}`)
      let size = 0
      try {
        const counted = new Transform({
          transform(chunk: Buffer, _encoding, next) {
            size += chunk.length
            next(size > config.attachmentLimit ? tooLarge() : null, chunk)
          },
        })
        await pipeline(request.raw, counted, createWriteStream(partial, { flags: 'wx' }))
        const { kind, type } = typeOf(await head(partial))
        await rename(partial, join(dir, id))
        const name = request.query.name
        await withAudit(
          db,
          async (trx) =>
            trx
              .insertInto('attachments')
              .values({
                id,
                document_id: request.params.id,
                uploaded_by: member.id,
                name,
                kind,
                type,
                size,
                created_at: now().toISOString(),
              })
              .execute(),
          () => ({
            actor: { member: member.id },
            action: 'attachment.create',
            target: { kind: 'attachment', id },
            outcome: 'done' as const,
          }),
          now,
        )
        return { id, name, kind, type, size }
      } finally {
        await rm(partial, { force: true })
      }
    },
  )

  app.get(
    '/api/attachments/:id',
    {
      schema: {
        params: byId,
        response: { 200: z.unknown().describe('The attachment'), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const row = await readable(member, request.params.id)
      if (row === undefined) throw httpError(404, 'no such attachment')
      return serve(reply, row)
    },
  )

  // A share link's viewer sees the attachments its document holds or refers to, while the link lives (FR-A-16).
  app.get(
    '/api/public/shares/:token/attachments/:id',
    {
      schema: {
        params: z.object({ token: z.string(), id: z.string() }),
        response: { 200: z.unknown().describe('The attachment'), default: errorResponse },
      },
    },
    async (request, reply) => {
      const share = await db
        .selectFrom('shares')
        .select('document_id')
        .where('token', '=', request.params.token)
        .where('revoked_at', 'is', null)
        .executeTakeFirst()
      const documentId = share?.document_id
      const place = documentId === undefined ? undefined : await placeOf(db, documentId)
      // Gone with a trashed document, and while its collection is archived (FR-B-17).
      if (
        documentId === undefined ||
        place?.status === 'trashed' ||
        place?.collection.archived === true
      )
        throw httpError(404, 'no such attachment')
      const row = await db
        .selectFrom('attachments')
        .selectAll()
        .where('id', '=', request.params.id)
        .where((w) =>
          w.or([
            w('document_id', '=', documentId),
            w.exists(
              w
                .selectFrom('attachment_refs')
                .select('attachment_id')
                .whereRef('attachment_id', '=', 'attachments.id')
                .where('attachment_refs.document_id', '=', documentId),
            ),
          ]),
        )
        .executeTakeFirst()
      if (row === undefined) throw httpError(404, 'no such attachment')
      return serve(reply, row)
    },
  )

  // A raster image of the document as its cover (FR-C-10, AC-C-10-2).
  app.put(
    '/api/documents/:id/cover',
    {
      schema: {
        params: byId,
        body: coverChoice,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor sets the cover')
      const chosen = request.body.attachmentId
      if (chosen !== null) {
        const row = await readable(member, chosen)
        if (row === undefined || !isRaster(row.type))
          throw httpError(400, 'a cover is a raster image')
      }
      await withAudit(
        db,
        async (trx) => {
          await trx
            .updateTable('documents')
            .set({ cover: chosen })
            .where('id', '=', request.params.id)
            .execute()
          if (chosen !== null) await referTo(trx, request.params.id, [chosen])
        },
        () => ({
          actor: { member: member.id },
          action: 'document.cover',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done' as const,
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // The sweep, at start and every hour (decision-22, the design of S3a step 7).
  const sweep = () => {
    void sweepAttachments(db, dir, now().getTime()).catch((error: unknown) => {
      app.log.error({ err: error }, 'attachment sweep failed')
    })
  }
  const every = setInterval(sweep, 60 * 60_000)
  every.unref()
  app.addHook('onReady', (done) => {
    sweep()
    done()
  })
  app.addHook('onClose', (_instance, done) => {
    clearInterval(every)
    done()
  })
}
