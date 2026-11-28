// Exporting a collection as one archive and importing one (components.md `content`; FR-B-13, FR-B-14,
// NFR-017, decision-19): a zip of markdown files with front matter, in the tree's folders. An export holds
// what the member reads and nothing from the trash, a git collection's documents as their files hold them
// (decision-25); an import is checked whole before anything is written, and each file it cannot place is skipped
// and reported. The files and images its documents hold travel with it, each under `_attachments/<id>/<name>`, and
// are stored where they are not yet (FR-G-27, task-75). Audited (FR-D-09).
import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { importResult, type ImportResult } from '@homelab/contract/archive'
import { errorResponse } from '@homelab/contract/errors'
import type { Icon } from '@homelab/contract/icons'
import type { FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import yauzl from 'yauzl'
import yazl from 'yazl'
import { z } from 'zod'
import { collectionOf, placesOf } from '../access/places.ts'
import { collectionRights, rightsAt } from '../access/rights.ts'
import { emojiOn } from '../admin/settings.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { GitStore } from '../git/git-store.ts'
import type { Member } from '../identity/identity.ts'
import { partAt } from '../git/parts.ts'
import type { DB } from '../storage/database-types.ts'
import {
  documentLinkOf,
  fileLink,
  fileName,
  fileOf,
  markdown,
  parseFile,
  rewriteLinks,
  uniqueNames,
} from './document-files.ts'
import { referTo } from './attachments.ts'
import { typeOf } from './file-type.ts'
import { iconOf } from './icons.ts'
import { hueOf } from './tags.ts'

const byId = z.object({ id: z.string() })

// Decision-19 point 8.
const most = { entries: 10_000, fileBytes: 20_000_000, expansion: 100 }

// The documents of a collection a member may read, trashed ones and their children left out (FR-B-13).
const readableDocuments = async (db: Kysely<DB>, member: Member, collectionId: string) => {
  // ponytail: every body of the collection in memory at once; read them a few at a time if collections grow past that.
  const rows = await db
    .selectFrom('documents')
    .select([
      'id',
      'parent_id',
      'title',
      'body',
      'status',
      'icon',
      'position',
      'created_at',
      'git_path',
    ])
    .where('collection_id', '=', collectionId)
    // The collection's documents: its templates are not among them (FR-B-11).
    .where('template', '=', 0)
    .orderBy('position')
    .orderBy('created_at')
    .execute()
  const places = await placesOf(
    db,
    rows.map((row) => row.id),
  )
  return rows.filter((row) => {
    const place = places.get(row.id)
    return place !== undefined && place.status !== 'trashed' && rightsAt(member, place).read
  })
}

const refused = (path: string, code: string) =>
  httpError(400, `archive refused: ${code}`, 'archive_refused', [{ path, code }])

const openZip = async (file: string) =>
  new Promise<yauzl.ZipFile>((resolve, reject) => {
    yauzl.open(
      file,
      { lazyEntries: true, autoClose: false, strictFileNames: true, validateEntrySizes: true },
      (error, zip) => {
        if (error === null) resolve(zip)
        else reject(refused('archive', 'not_a_zip'))
      },
    )
  })

// Every entry, read from the central directory only; a name yauzl finds unsafe refuses the archive.
const entriesOf = async (zip: yauzl.ZipFile) =>
  new Promise<yauzl.Entry[]>((resolve, reject) => {
    const entries: yauzl.Entry[] = []
    zip.on('entry', (entry: yauzl.Entry) => {
      entries.push(entry)
      if (entries.length > most.entries) reject(refused('archive', 'too_many_files'))
      else zip.readEntry()
    })
    zip.on('end', () => {
      resolve(entries)
    })
    zip.on('error', () => {
      reject(refused('archive', 'unsafe_name'))
    })
    zip.readEntry()
  })

// The attachments a document's text holds, an image or a file, by their identifiers (decision-22).
const attachmentsOf = (body: string): string[] => [
  ...new Set(
    [...body.matchAll(/\]\(attachment:([0-9a-f-]{36})\)/g)].map((found) => found[1] ?? ''),
  ),
]
// An attachment's place in the archive: its identifier, and its name made safe for a file name.
const attachmentEntry = /^_attachments\/([0-9a-f-]{36})\/([^/]+)$/
const attachmentPath = (id: string, name: string) =>
  `_attachments/${id}/${name.replaceAll(/[\p{Cc}:/\\]/gu, '_').slice(0, 200) || 'file'}`

const symbolicLink = 0o120000
const unsafeCharacters = /[\p{Cc}:]/u
const bytes = (text: string) => Buffer.byteLength(text, 'utf8')

// Decision-19 point 8: the whole archive checked before anything is written.
const check = (entries: readonly yauzl.Entry[], limit: number, attachmentLimit: number): void => {
  const names = new Set<string>()
  let total = 0
  const spans: [number, number][] = []
  for (const entry of entries) {
    const name = entry.fileName.replace(/\/$/, '')
    if (entry.isEncrypted()) throw refused(entry.fileName, 'encrypted')
    if (entry.compressionMethod !== 0 && entry.compressionMethod !== 8)
      throw refused(entry.fileName, 'compression')
    if (((entry.externalFileAttributes >>> 16) & 0o170000) === symbolicLink)
      throw refused(entry.fileName, 'symbolic_link')
    const segments = name.split('/')
    if (
      bytes(name) > 1024 ||
      segments.some((segment) => segment === '' || bytes(segment) > 255) ||
      unsafeCharacters.test(name)
    )
      throw refused(entry.fileName, 'unsafe_name')
    const attached = attachmentEntry.test(name)
    const folder = entry.fileName.endsWith('/')
    if (!folder && !attached && (!name.endsWith('.md') || name.startsWith('_attachments/')))
      throw refused(entry.fileName, 'not_markdown')
    if (attached && entry.uncompressedSize > attachmentLimit)
      throw refused(entry.fileName, 'file_too_large')
    const folded = name.normalize('NFC').toLowerCase()
    if (names.has(folded)) throw refused(entry.fileName, 'duplicate_name')
    names.add(folded)
    if (entry.uncompressedSize > most.fileBytes) throw refused(entry.fileName, 'file_too_large')
    if (entry.uncompressedSize > Math.max(entry.compressedSize, 1) * most.expansion)
      throw refused(entry.fileName, 'expands_too_much')
    total += entry.uncompressedSize
    // The local header is at least 30 bytes and the name; its extra field may add more.
    spans.push([
      entry.relativeOffsetOfLocalHeader,
      entry.relativeOffsetOfLocalHeader + 30 + entry.fileNameLength + entry.compressedSize,
    ])
  }
  if (total > limit) throw refused('archive', 'too_large')
  spans.sort((a, b) => a[0] - b[0])
  for (const [index, [start]] of spans.entries()) {
    const before = spans[index - 1]
    if (before !== undefined && start < before[1]) throw refused('archive', 'overlapping_entries')
  }
}

const readText = async (zip: yauzl.ZipFile, entry: yauzl.Entry) =>
  (await readBytes(zip, entry)).toString('utf8')

const readBytes = async (zip: yauzl.ZipFile, entry: yauzl.Entry) =>
  new Promise<Buffer>((resolve, reject) => {
    zip.openReadStream(entry, (error, stream) => {
      if (error !== null) {
        reject(refused(entry.fileName, 'unreadable'))
        return
      }
      const parts: Buffer[] = []
      stream.on('data', (part: Buffer) => {
        parts.push(part)
      })
      stream.on('error', () => {
        reject(refused(entry.fileName, 'unreadable'))
      })
      stream.on('end', () => {
        resolve(Buffer.concat(parts))
      })
    })
  })

type Skipped = ImportResult['skipped'][number]

// Where a folder of the archive lands: a document of the collection, or its top; and whether the member
// may write there.
interface Target {
  readonly parentId: string | null
  readonly editable: boolean
}

const writeDocument = async (
  trx: Transaction<DB>,
  member: Member,
  at: string,
  collectionId: string,
  parentId: string | null,
  position: number,
  { fields, body }: Readonly<NonNullable<ReturnType<typeof parseFile>>>,
  emoji: boolean,
): Promise<string> => {
  const free =
    fields.id !== undefined &&
    (await trx
      .selectFrom('documents')
      .select('id')
      .where('id', '=', fields.id)
      .executeTakeFirst()) === undefined
  const id = free && fields.id !== undefined ? fields.id : randomUUID()
  const icon: Icon | null = fields.icon?.kind === 'emoji' && !emoji ? null : fields.icon
  await trx
    .insertInto('documents')
    .values({
      id,
      collection_id: collectionId,
      parent_id: parentId,
      title: fields.title,
      body,
      status: fields.status,
      icon: icon === null ? null : JSON.stringify(icon),
      created_by: member.id,
      created_at: at,
      updated_at: at,
      position,
    })
    .execute()
  for (const name of new Set(fields.tags)) {
    await trx
      .insertInto('tags')
      .values({ name, hue: hueOf(name) })
      .onConflict((conflict) => conflict.column('name').doNothing())
      .execute()
    await trx.insertInto('document_tags').values({ document_id: id, tag: name }).execute()
  }
  return id
}

export const registerExportImport = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  config: Pick<Config, 'dataDir' | 'importLimit' | 'importRate' | 'publicUrl' | 'attachmentLimit'>,
  now: () => Date,
  git: Readonly<GitStore>,
): void => {
  const origin = new URL(config.publicUrl).origin
  const attachmentDir = join(config.dataDir, 'attachments')
  // An archive is read as it arrives, never parsed into memory (decision-19 point 6).
  app.addContentTypeParser('application/zip', (_request, payload, done) => {
    done(null, payload)
  })

  const readableCollection = async (member: Member, id: string) => {
    const place = await collectionOf(db, id)
    const rights = place === undefined ? undefined : collectionRights(member, place)
    if (place === undefined || rights === undefined || !rights.read)
      throw httpError(404, 'no such collection')
    return { place, rights }
  }

  app.get(
    '/api/collections/:id/export',
    {
      schema: {
        params: byId,
        response: { 200: z.unknown().describe('A zip archive'), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      await readableCollection(member, request.params.id)
      const collection = await db
        .selectFrom('collections')
        .select(['name'])
        .where('id', '=', request.params.id)
        .executeTakeFirstOrThrow()
      const documents = await readableDocuments(db, member, request.params.id)
      // Documents in a repository as their files hold them: members by their address (FR-C-01).
      // ponytail: one query per file for its part; one per part if exports of large bound trees grow slow.
      const bodies = new Map<string, string>()
      for (const document of documents) {
        if (document.git_path === null) continue
        const part = await partAt(db, document.id)
        if (part === undefined) continue
        const text = await readFile(join(git.open(part.key).dir, document.git_path), 'utf8').catch(
          () => undefined,
        )
        const body = text === undefined ? undefined : parseFile(text, document.title)?.body
        if (body !== undefined) bodies.set(document.id, body)
      }
      const tags = await db
        .selectFrom('document_tags')
        .select(['document_id', 'tag'])
        .where(
          'document_id',
          'in',
          documents.length === 0 ? [''] : documents.map((each) => each.id),
        )
        .orderBy('tag')
        .execute()
      // Where each document's file goes in the archive, before any is written: links between them name these.
      const paths = new Map<string, string>()
      const place = (parentId: string | null, folder: string) => {
        const siblings = documents.filter((each) => each.parent_id === parentId)
        const names = uniqueNames(siblings.map((each) => each.title))
        for (const [order, document] of siblings.entries()) {
          const name = `${folder}${names[order] ?? '_'}`
          paths.set(document.id, `${name}.md`)
          place(document.id, `${name}/`)
        }
      }
      place(null, '')
      const byGitPath = new Map(
        documents.flatMap((each) =>
          each.git_path === null ? [] : [[each.git_path, each.id] as const],
        ),
      )
      // A body's links to documents in the archive are links between their files (FR-B-13, AC-B-13-2): from the
      // system's addresses, or from a git file's links by the paths they had in its repository.
      const linked = (document: (typeof documents)[number], body: string): string => {
        const path = paths.get(document.id) ?? ''
        return rewriteLinks(body, (destination) => {
          const address = documentLinkOf(destination, origin)
          const named =
            address === undefined && document.git_path !== null
              ? fileOf(document.git_path, destination)
              : undefined
          const id = address?.id ?? (named === undefined ? undefined : byGitPath.get(named.path))
          const target = id === undefined ? undefined : paths.get(id)
          return target === undefined
            ? undefined
            : `${fileLink(path, target)}${address?.fragment ?? named?.fragment ?? ''}`
        })
      }
      const zip = new yazl.ZipFile()
      const add = (parentId: string | null, folder: string) => {
        const siblings = documents.filter((each) => each.parent_id === parentId)
        const names = uniqueNames(siblings.map((each) => each.title))
        for (const [order, document] of siblings.entries()) {
          const name = `${folder}${names[order] ?? '_'}`
          const icon = iconOf(document.icon)
          const own = tags.filter((each) => each.document_id === document.id)
          zip.addBuffer(
            Buffer.from(
              markdown(
                {
                  id: document.id,
                  title: document.title,
                  order,
                  status: document.status === 'archived' ? 'archived' : 'active',
                  ...(own.length === 0 ? {} : { tags: own.map((each) => each.tag) }),
                  ...(icon === null ? {} : { icon }),
                },
                linked(document, bodies.get(document.id) ?? document.body),
              ),
            ),
            `${name}.md`,
          )
          add(document.id, `${name}/`)
        }
      }
      add(null, '')
      // The files and images the documents hold, those still stored; none their texts do not name.
      const held = [
        ...new Set(documents.flatMap((each) => attachmentsOf(bodies.get(each.id) ?? each.body))),
      ]
      const attached = await db
        .selectFrom('attachments')
        .select(['id', 'name'])
        .where('id', 'in', held.length === 0 ? [''] : held)
        .orderBy('id')
        .execute()
      for (const each of attached) {
        const path = join(attachmentDir, each.id)
        if ((await stat(path).catch(() => undefined))?.isFile() === true)
          zip.addFile(path, attachmentPath(each.id, each.name))
      }
      zip.end()
      await withAudit(
        db,
        async () => Promise.resolve(),
        () => ({
          actor: { member: member.id },
          action: 'collection.export',
          target: { kind: 'collection', id: request.params.id },
          outcome: 'done' as const,
        }),
        now,
      )
      const file = `${fileName(collection.name)} ${now().toISOString().slice(0, 10)}.zip`
      return reply
        .header('content-type', 'application/zip')
        .header(
          'content-disposition',
          // The plain name in ASCII for browsers that read only it, the exact one beside it (RFC 6266).
          `attachment; filename="${file.replaceAll(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(file)}`,
        )
        .header('x-accel-buffering', 'no')
        .send(zip.outputStream)
    },
  )

  app.post(
    '/api/collections/:id/import',
    {
      schema: {
        params: byId,
        response: {
          200: importResult,
          default: errorResponse,
        },
      },
      config: { rateLimit: { max: config.importRate, timeWindow: 60_000 } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const { place, rights } = await readableCollection(member, request.params.id)
      if (!rights.edit) throw httpError(403, 'only who edits a collection imports into it')
      const tooLarge = () =>
        httpError(413, 'archive too large', 'import_too_large', [
          { path: 'archive', code: 'too_large', limit: config.importLimit },
        ])
      if (Number(request.headers['content-length'] ?? 0) > config.importLimit) throw tooLarge()
      const dir = await mkdtemp(join(config.dataDir, 'import-'))
      try {
        const file = join(dir, 'archive.zip')
        let received = 0
        const counted = new Transform({
          transform(chunk: Buffer, _encoding, next) {
            received += chunk.length
            next(received > config.importLimit ? tooLarge() : null, chunk)
          },
        })
        await pipeline(request.raw, counted, createWriteStream(file))
        const zip = await openZip(file)
        try {
          const entries = await entriesOf(zip)
          check(entries, config.importLimit, config.attachmentLimit)
          return await importEntries(zip, entries, member, request.params.id, place)
        } finally {
          zip.close()
        }
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
  )

  // The files, parents before children, placed in one change with its audit entry (FR-B-14).
  const importEntries = async (
    zip: yauzl.ZipFile,
    entries: readonly yauzl.Entry[],
    member: Member,
    collectionId: string,
    place: NonNullable<Awaited<ReturnType<typeof collectionOf>>>,
  ) => {
    const attachments = new Map(
      entries.flatMap((entry) => {
        const found = attachmentEntry.exec(entry.fileName)
        return found === null ? [] : [[found[1] ?? '', { entry, name: found[2] ?? '' }] as const]
      }),
    )
    const files = entries
      .filter((entry) => !entry.fileName.endsWith('/') && !attachmentEntry.test(entry.fileName))
      .toSorted(
        (a, b) =>
          a.fileName.split('/').length - b.fileName.split('/').length ||
          a.fileName.localeCompare(b.fileName),
      )
    const existing = await db
      .selectFrom('documents')
      .select(['id', 'parent_id', 'title'])
      .where('collection_id', '=', collectionId)
      .where('template', '=', 0)
      .execute()
    const places = await placesOf(
      db,
      existing.map((each) => each.id),
    )
    const emoji = await emojiOn(db)
    const at = now().toISOString()
    const skipped: Skipped[] = []
    let imported = 0
    await withAudit(
      db,
      async (trx) => {
        const targets = new Map<string, Target>([
          ['', { parentId: null, editable: collectionRights(member, place).edit }],
        ])
        const children = new Map<string | null, { id: string; title: string }[]>()
        for (const each of existing) {
          const list = children.get(each.parent_id) ?? []
          list.push(each)
          children.set(each.parent_id, list)
        }
        const editableExisting = (id: string) => {
          const located = places.get(id)
          return located !== undefined && rightsAt(member, located).edit
        }
        // A folder with no file of its own lands on the document of its name, if there is one.
        const targetOf = (folder: string): Target | undefined => {
          const known = targets.get(folder)
          if (known !== undefined) return known
          const cut = folder.lastIndexOf('/')
          const above = targetOf(cut === -1 ? '' : folder.slice(0, cut))
          if (above === undefined) return undefined
          const name = folder.slice(cut + 1)
          const found = children
            .get(above.parentId)
            ?.find((each) => fileName(each.title).toLowerCase() === name.toLowerCase())
          return found === undefined
            ? undefined
            : { parentId: found.id, editable: above.editable && editableExisting(found.id) }
        }
        const nextPosition = new Map<string | null, number>()
        const made: { readonly path: string; readonly id: string; readonly body: string }[] = []
        for (const entry of files) {
          const path = entry.fileName
          const cut = path.lastIndexOf('/')
          const folder = cut === -1 ? '' : path.slice(0, cut)
          const stem = path.slice(cut + 1, -'.md'.length)
          const own = `${folder === '' ? '' : `${folder}/`}${stem}`
          const target = targetOf(folder)
          if (target === undefined) {
            skipped.push({ path, reason: 'no_parent' })
            continue
          }
          if (!target.editable) {
            skipped.push({ path, reason: 'not_editable' })
            targets.set(own, { parentId: null, editable: false })
            continue
          }
          const parsed = parseFile(await readText(zip, entry), stem)
          if (parsed === undefined) {
            skipped.push({ path, reason: 'front_matter' })
            continue
          }
          const siblings = children.get(target.parentId) ?? []
          const taken = siblings.find(
            (each) => each.title.toLowerCase() === parsed.fields.title.toLowerCase(),
          )
          if (taken !== undefined) {
            skipped.push({ path, reason: 'name_taken' })
            targets.set(own, {
              parentId: taken.id,
              editable: editableExisting(taken.id),
            })
            continue
          }
          // After the documents already there, in the archive's order.
          const base = nextPosition.get(target.parentId) ?? siblings.length
          nextPosition.set(target.parentId, base)
          const id = await writeDocument(
            trx,
            member,
            at,
            collectionId,
            target.parentId,
            base + (parsed.fields.order ?? 0),
            parsed,
            emoji,
          )
          made.push({ path, id, body: parsed.body })
          siblings.push({ id, title: parsed.fields.title })
          children.set(target.parentId, siblings)
          targets.set(own, { parentId: id, editable: true })
          imported += 1
        }
        // The files and images each document holds: stored once, from the archive where this instance has none
        // under that identifier, their type found again from their bytes as an upload's is (FR-G-27, decision-22).
        for (const each of made) {
          const ids = attachmentsOf(each.body)
          for (const id of ids) {
            const carried = attachments.get(id)
            const known = await trx
              .selectFrom('attachments')
              .select('id')
              .where('id', '=', id)
              .executeTakeFirst()
            if (known !== undefined || carried === undefined) continue
            const content = await readBytes(zip, carried.entry)
            const { kind, type } = typeOf(content)
            await mkdir(attachmentDir, { recursive: true })
            await writeFile(join(attachmentDir, id), content)
            await trx
              .insertInto('attachments')
              .values({
                id,
                document_id: each.id,
                uploaded_by: member.id,
                name: carried.name,
                kind,
                type,
                size: content.length,
                created_at: at,
              })
              .execute()
          }
          await referTo(trx, each.id, ids)
        }
        // Each relative link between two files imported opens the document imported from the file it names
        // (FR-B-14, AC-B-13-2).
        const byFile = new Map(made.map((each) => [each.path, each.id]))
        for (const each of made) {
          const body = rewriteLinks(each.body, (destination) => {
            const named = fileOf(each.path, destination)
            const id = named === undefined ? undefined : byFile.get(named.path)
            return id === undefined || named === undefined
              ? undefined
              : `/documents/${id}${named.fragment}`
          })
          if (body !== each.body)
            await trx.updateTable('documents').set({ body }).where('id', '=', each.id).execute()
        }
      },
      () => ({
        actor: { member: member.id },
        action: 'collection.import',
        target: { kind: 'collection', id: collectionId },
        outcome: 'done',
      }),
      now,
    )
    return { imported, skipped: skipped.toSorted((a, b) => a.path.localeCompare(b.path)) }
  }
}
