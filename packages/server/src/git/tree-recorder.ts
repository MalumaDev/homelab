// A git collection's tree kept in its repository (FR-B-02, AC-B-02-1; decision-25 points 5 to 7): after any
// change to it, the files are laid out again from the database as the export lays them (data-model.md, "Document
// files") and the difference committed, its author the member who made the change. A document's body is kept as
// its file holds it, the last version's; a version writes its document's body anew, committed by its authors
// (`Edit:`). Attachments are files of `docs/assets/`, each written by the first commit that links it and removed
// by the one that drops its last link (decision-25 point 7). Done after the answer, one collection at a time, so
// the repository always ends as the last state, whatever failed before.
import { readFile, readdir } from 'node:fs/promises'
import { join, posix } from 'node:path'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import type { App } from '../app.ts'
import { contentOf } from '../content/document-content.ts'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import {
  fileName,
  fromGitBody,
  markdown,
  toGitBody,
  uniqueNames,
} from '../content/document-files.ts'
import { iconOf } from '../content/icons.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent } from '../realtime/realtime.ts'
import type { DB } from '../storage/database-types.ts'
import type { GitStore, Person } from './git-store.ts'

// The routes that change a tree, and where each names its collection or document.
const changes = new Map<string, 'collection' | 'document'>([
  ['POST /api/collections/:id/documents', 'collection'],
  ['POST /api/collections/:id/import', 'collection'],
  ['POST /api/documents/:id/documents', 'document'],
  ['PUT /api/documents/:id/title', 'document'],
  ['PUT /api/documents/:id/place', 'document'],
  ['PUT /api/documents/:id/status', 'document'],
  ['PUT /api/documents/:id/tags', 'document'],
  ['PUT /api/documents/:id/icon', 'document'],
])

interface Laid {
  readonly id: string
  readonly title: string
  readonly path: string
  readonly text: (body: string) => string
}

// Every document of the collection not in the trash, where its file goes and what its front matter says.
const layout = async (db: Kysely<DB>, collectionId: string) => {
  const rows = await db
    .selectFrom('documents')
    .select(['id', 'parent_id', 'title', 'status', 'icon', 'content', 'body', 'git_path'])
    .where('collection_id', '=', collectionId)
    .where('template', '=', 0)
    .orderBy('position')
    .orderBy('created_at')
    .execute()
  const tags = await db
    .selectFrom('document_tags')
    .innerJoin('documents', 'documents.id', 'document_tags.document_id')
    .select(['document_tags.document_id', 'document_tags.tag'])
    .where('documents.collection_id', '=', collectionId)
    .orderBy('document_tags.tag')
    .execute()
  const laid: Laid[] = []
  const place = (parentId: string | null, folder: string) => {
    const siblings = rows.filter((row) => row.parent_id === parentId && row.status !== 'trashed')
    // At the top level `assets` is the attachments' folder, never a document's (decision-25 point 7).
    const names =
      parentId === null
        ? uniqueNames(['assets', ...siblings.map((row) => row.title)]).slice(1)
        : uniqueNames(siblings.map((row) => row.title))
    for (const [order, row] of siblings.entries()) {
      const name = `${folder}${names[order] ?? '_'}`
      const icon = iconOf(row.icon)
      const own = tags.filter((each) => each.document_id === row.id).map((each) => each.tag)
      laid.push({
        id: row.id,
        title: row.title,
        path: `${name}.md`,
        text: (body) =>
          markdown(
            {
              id: row.id,
              title: row.title,
              order,
              status: row.status === 'archived' ? 'archived' : 'active',
              ...(own.length === 0 ? {} : { tags: own }),
              ...(icon === null ? {} : { icon }),
            },
            body,
          ),
      })
      // A document in the trash takes everything under it out with it (FR-B-09).
      place(row.id, `${name}/`)
    }
  }
  place(null, 'docs/')
  return { rows, laid }
}

// A path's folder and its file's name.
const folder = (path: string): string => path.slice(0, path.lastIndexOf('/'))
const name = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

// What a file held, or nothing where there was none.
const fileText = async (dir: string, path: string | null): Promise<string | undefined> => {
  if (path === null) return undefined
  try {
    return await readFile(join(dir, path), 'utf8')
  } catch {
    return undefined
  }
}

// A file name in a link: what would end the link or be read as an escape written as one.
const linked = (file: string): string =>
  file.replaceAll(
    /[ ()%]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )

// Where a document's links to `docs/assets/` start from its file: `assets/` beside a top-level one, one `../`
// more for each folder below.
const assetsFrom = (path: string): string => `${'../'.repeat(path.split('/').length - 2)}assets/`
const assetLink = /\]\((?:\.\.\/)*assets\/([^)\s]+)\)/g

// A body's links to the attachments made relative to where its file now is.
const relinked = (body: string, path: string): string =>
  body.replaceAll(assetLink, (_link, file: string) => `](${assetsFrom(path)}${file})`)

// An attachment's file name as uploaded, unique among the collection's without case, a number before its
// extension.
const assetName = (uploaded: string, taken: Set<string>): string => {
  const base = fileName(uploaded)
  const dot = base.lastIndexOf('.')
  const [stem, extension] = dot > 0 ? [base.slice(0, dot), base.slice(dot)] : [base, '']
  let chosen = base
  for (let n = 2; taken.has(chosen.normalize('NFC').toLowerCase()); n++)
    chosen = `${stem} (${String(n)})${extension}`
  taken.add(chosen.normalize('NFC').toLowerCase())
  return chosen
}

// The files of a folder, none when there is no folder.
const filesIn = async (dir: string): Promise<string[]> => {
  try {
    return (await readdir(dir, { withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
  } catch {
    return []
  }
}

// The body of a file: what follows its front matter.
const bodyOf = (text: string): string =>
  /^---\r?\n[\s\S]*?\r?\n---\r?\n(?:\r?\n)?([\s\S]*)$/.exec(text)?.[1] ?? text

// What real time asks of a git collection (decision-25 point 5).
export interface GitDocuments {
  // A version committed, by its authors in the order of their first change (FR-D-01).
  readonly version: (documentId: string, content: JSONContent, authors: readonly string[]) => void
  // A git document as its file holds it; nothing for a document with no file.
  readonly fromFile: (documentId: string) => Promise<JSONContent | undefined>
}

export const registerTreeRecorder = (
  app: App,
  db: Kysely<DB>,
  git: Readonly<GitStore>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  live: LiveContent,
  // Where attachments' bytes are kept (decision-22).
  attachments: string,
): GitDocuments => {
  // ponytail: the whole tree laid out again on every change; per-document writes if collections grow past
  // thousands of documents.
  const record = async (
    collectionId: string,
    authors: readonly Person[],
    edited?: { readonly id: string; readonly content: JSONContent },
  ) => {
    const collection = await db
      .selectFrom('collections')
      .select('storage')
      .where('id', '=', collectionId)
      .executeTakeFirst()
    if (collection?.storage !== 'git') return
    const repository = git.open(collectionId)
    const { rows, laid } = await layout(db, collectionId)
    const before = new Map(rows.map((row) => [row.id, row.git_path]))
    const members = await db.selectFrom('members').select(['id', 'email']).execute()
    // The collection's attachments and the edited document's, each with its file once it has one.
    const assets = new Map(
      (
        await db
          .selectFrom('attachments')
          .leftJoin('documents', 'documents.id', 'attachments.document_id')
          .select(['attachments.id', 'attachments.name', 'attachments.git_path'])
          .where((w) =>
            w.or([
              w('documents.collection_id', '=', collectionId),
              w('attachments.id', 'in', [...(edited ? attachmentsIn(edited.content) : []), '']),
            ]),
          )
          .execute()
      ).map((row) => [row.id, row]),
    )
    const onDisk = await filesIn(join(repository.dir, 'docs', 'assets'))
    const taken = new Set(
      [
        ...onDisk,
        ...[...assets.values()].flatMap((row) =>
          row.git_path === null ? [] : [posix.basename(row.git_path)],
        ),
      ].map((file) => file.normalize('NFC').toLowerCase()),
    )
    const assigned = new Map<string, string>()
    const assetPath = (id: string): string | undefined => {
      const row = assets.get(id)
      if (row === undefined) return undefined
      if (row.git_path !== null) return row.git_path
      const path = `docs/assets/${assetName(row.name, taken)}`
      assets.set(id, { ...row, git_path: path })
      assigned.set(id, path)
      return path
    }
    const writingFor = (path: string) => ({
      addressOf: (id: string) => members.find((member) => member.id === id)?.email ?? undefined,
      pathOf: (id: string) => {
        const found = assetPath(id)
        return found === undefined
          ? undefined
          : `${assetsFrom(path)}${linked(posix.basename(found))}`
      },
    })
    const writes: (readonly [string, string | Uint8Array])[] = []
    const said: string[] = []
    for (const document of laid) {
      const previous = before.get(document.id) ?? null
      const old = await fileText(repository.dir, previous)
      const row = rows.find((each) => each.id === document.id)
      const fresh = edited?.id === document.id ? edited.content : undefined
      const writing = writingFor(document.path)
      const body =
        fresh !== undefined
          ? toGitBody(fresh, writing)
          : old === undefined || row === undefined
            ? toGitBody(
                contentOf(row ?? { id: document.id, content: null, body: '' }, live),
                writing,
              )
            : relinked(bodyOf(old), document.path)
      const text = document.text(body)
      writes.push([document.path, text])
      if (previous === null || old === undefined) said.push(`Create: ${document.title}`)
      else if (previous !== document.path) {
        // A document carried along by its parent's rename or move is not a change of its own.
        const parent = laid.find((each) => each.id === row?.parent_id)
        const parentBefore = before.get(row?.parent_id ?? '') ?? null
        const carried =
          name(previous) === name(document.path) &&
          parent !== undefined &&
          parentBefore !== null &&
          folder(previous) === parentBefore.replace(/\.md$/, '') &&
          folder(document.path) === parent.path.replace(/\.md$/, '')
        if (!carried)
          said.push(
            `${folder(previous) === folder(document.path) ? 'Rename' : 'Move'}: ${document.title}`,
          )
      } else if (old !== text)
        said.push(`${fresh === undefined ? 'Update' : 'Edit'}: ${document.title}`)
    }
    const kept = new Set(laid.map((each) => each.path))
    const removes = rows.flatMap((row) =>
      row.git_path === null || kept.has(row.git_path) ? [] : [row.git_path],
    )
    // Each attachment a file links written when it is new to the repository, each no file links removed.
    const linkedTo = new Set(
      writes.flatMap(([, text]) =>
        typeof text === 'string'
          ? [...text.matchAll(assetLink)].map((found) => decodeURIComponent(found[1] ?? ''))
          : [],
      ),
    )
    for (const [id, row] of assets) {
      if (row.git_path === null) continue
      const file = posix.basename(row.git_path)
      if (linkedTo.has(file) && (assigned.has(id) || !onDisk.includes(file)))
        writes.push([row.git_path, await readFile(join(attachments, id))])
    }
    for (const file of onDisk) if (!linkedTo.has(file)) removes.push(`docs/assets/${file}`)
    for (const row of rows)
      if (row.git_path !== null && !laid.some((each) => each.id === row.id))
        said.push(`Trash: ${row.title}`)
    if (said.length === 0) return
    // Kept before the commit: a file named but not yet in the repository is written by the next one.
    for (const [id, path] of assigned)
      await db.updateTable('attachments').set({ git_path: path }).where('id', '=', id).execute()
    const head = await repository.commit({
      writes,
      removes,
      authors,
      message:
        said.length === 1
          ? (said[0] ?? '')
          : `${said[0] ?? ''} and ${String(said.length - 1)} more\n\n${said.join('\n')}`,
    })
    await db.transaction().execute(async (trx) => {
      for (const row of rows) {
        const path = laid.find((each) => each.id === row.id)?.path ?? null
        if (path !== row.git_path)
          await trx
            .updateTable('documents')
            .set({ git_path: path })
            .where('id', '=', row.id)
            .execute()
      }
      await trx
        .updateTable('collections')
        .set({ git_head: head })
        .where('id', '=', collectionId)
        .execute()
    })
  }

  // One collection at a time: each record reads the tree as it is when its turn comes.
  const queues = new Map<string, Promise<void>>()
  const queued = (collectionId: string, work: () => Promise<void>) => {
    const next = (queues.get(collectionId) ?? Promise.resolve())
      .then(work)
      .catch((error: unknown) => {
        app.log.error({ err: error }, 'a git collection’s tree was not committed')
      })
    queues.set(collectionId, next)
  }

  app.addHook('onResponse', async (request, reply) => {
    const where = changes.get(`${request.method} ${request.routeOptions.url ?? ''}`)
    if (where === undefined || reply.statusCode >= 300) return
    const params: unknown = request.params
    const id: unknown =
      typeof params === 'object' && params !== null ? Reflect.get(params, 'id') : undefined
    if (typeof id !== 'string') return
    const collectionId =
      where === 'collection'
        ? id
        : (
            await db
              .selectFrom('documents')
              .select('collection_id')
              .where('id', '=', id)
              .executeTakeFirst()
          )?.collection_id
    if (collectionId === undefined) return
    const member = await authenticate(request)
    queued(collectionId, async () =>
      record(collectionId, [{ name: member.name, email: member.email ?? '' }]),
    )
  })

  const placeOf = async (documentId: string) =>
    db
      .selectFrom('documents')
      .select(['collection_id', 'git_path'])
      .where('id', '=', documentId)
      .executeTakeFirst()

  return {
    version: (documentId, content, authors) => {
      void placeOf(documentId).then(
        (found) => {
          if (found === undefined) return
          queued(found.collection_id, async () => {
            const named = await db
              .selectFrom('members')
              .select(['id', 'display_name', 'email'])
              .where('id', 'in', [...authors, ''])
              .execute()
            const people = authors.flatMap((id) =>
              named
                .filter((member) => member.id === id)
                .map((member) => ({ name: member.display_name, email: member.email ?? '' })),
            )
            await record(found.collection_id, people, { id: documentId, content })
          })
        },
        (error: unknown) => {
          app.log.error({ err: error }, 'a git document’s version was not committed')
        },
      )
    },
    fromFile: async (documentId) => {
      const found = await placeOf(documentId)
      if (found?.git_path == null) return undefined
      const text = await fileText(git.open(found.collection_id).dir, found.git_path)
      if (text === undefined) return undefined
      const members = await db.selectFrom('members').select(['id', 'email']).execute()
      const assets = await db
        .selectFrom('attachments')
        .select(['id', 'git_path'])
        .where('git_path', 'is not', null)
        .execute()
      const folderOf = posix.dirname(found.git_path)
      return fromGitBody(bodyOf(text), {
        memberOf: (address) => members.find((member) => member.email === address)?.id,
        attachmentOf: (src) => {
          const path = posix.normalize(posix.join(folderOf, decodeURIComponent(src)))
          return assets.find((asset) => asset.git_path === path)?.id
        },
      })
    },
  }
}
