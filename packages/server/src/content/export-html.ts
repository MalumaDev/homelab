// A document exported as one HTML file (FR-B-24, decision-24 point 3): drawn from its JSON on the server, with
// the document styles and the theme's tokens of the client's build (`export.css`), its images and Twemoji
// drawings inside as `data:` addresses, no script, and a policy of its own so that, opened from a disk, it
// fetches and runs nothing. A file attached is named, not inside. For whoever may read it; audited (FR-D-09).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorResponse } from '@homelab/contract/errors'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import { emojiFile, emojiRuns } from '@homelab/editor-schema/emoji'
import { toHTML } from '@homelab/editor-schema/render'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent } from '../realtime/realtime.ts'
import type { DB } from '../storage/database-types.ts'
import { disposition } from './attachments.ts'
import { contentOf } from './document-content.ts'

const policy = "default-src 'none'; img-src data:; style-src 'unsafe-inline'"

const escape = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

// A file read whole, or nothing where it is not there (a build without the file, an attachment swept).
const bytesOf = async (path: string): Promise<Buffer | undefined> => {
  try {
    return await readFile(path)
  } catch {
    return undefined
  }
}

const dataAddress = (type: string, bytes: Buffer | undefined): string =>
  bytes === undefined ? 'data:,' : `data:${type};base64,${bytes.toString('base64')}`

// Every emoji written in the document, once each.
const emojiIn = (document: JSONContent): ReadonlySet<string> => {
  const found = new Set<string>()
  const walk = (node: JSONContent) => {
    for (const run of emojiRuns(node.text ?? '')) if (run.emoji) found.add(run.text)
    for (const child of node.content ?? []) walk(child)
  }
  walk(document)
  return found
}

const sizeText = (bytes: number): string =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${String(Math.max(1, Math.round(bytes / 1000)))} kB`

export const registerExportHtml = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  config: Pick<Config, 'dataDir' | 'clientDir'>,
  now: () => Date,
  live: LiveContent,
): void => {
  app.get(
    '/api/documents/:id/export.html',
    {
      schema: {
        params: z.object({ id: z.string() }),
        response: {
          200: z.string().describe('The document as one HTML file'),
          default: errorResponse,
        },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const documentId = request.params.id
      if ((await documentAt(db, member, documentId)) === undefined)
        throw httpError(404, 'no such document')
      const row = await db
        .selectFrom('documents')
        .select(['title', 'content', 'body'])
        .where('id', '=', documentId)
        .executeTakeFirstOrThrow()
      const content = contentOf({ ...row, id: documentId }, live)

      // Its images, only those the document holds or refers to (FR-C-11), and its emoji, read once each.
      const ids = attachmentsIn(content)
      const rows =
        ids.length === 0
          ? []
          : await db
              .selectFrom('attachments')
              .select(['id', 'type'])
              .where('id', 'in', ids)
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
              .execute()
      const images = new Map<string, string>()
      for (const attachment of rows)
        images.set(
          attachment.id,
          dataAddress(
            attachment.type,
            await bytesOf(join(config.dataDir, 'attachments', attachment.id)),
          ),
        )
      const emoji = new Map<string, string>()
      for (const each of emojiIn(content))
        emoji.set(
          each,
          dataAddress('image/svg+xml', await bytesOf(join(config.clientDir, emojiFile(each)))),
        )
      const css = (await bytesOf(join(config.clientDir, 'export.css')))?.toString('utf8') ?? ''

      const drawn = toHTML(content, {
        image: (id) => images.get(id) ?? 'data:,',
        file: () => undefined,
        emoji: (each) => emoji.get(each) ?? 'data:,',
        size: sizeText,
      })
      const title = escape(row.title)
      const file = `<!doctype html>
<html lang="${member.language}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${css.replaceAll('</', '<\\/')}</style>
</head>
<body>
<main class="exported">
<h1>${title}</h1>
<div class="document-body">${drawn}</div>
</main>
</body>
</html>
`
      await withAudit(
        db,
        async () => Promise.resolve(),
        () => ({
          actor: { member: member.id },
          action: 'document.export',
          target: { kind: 'document', id: documentId },
          outcome: 'done' as const,
        }),
        now,
      )
      return reply
        .type('text/html; charset=utf-8')
        .header('content-disposition', disposition('attachment', `${row.title}.html`))
        .header('cache-control', 'private, no-store')
        .send(file)
    },
  )
}
