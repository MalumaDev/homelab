// A git collection's tree kept in its repository (FR-B-02, AC-B-02-1; decision-25 points 5 to 7): after any
// change to it, the files are laid out again from the database as the export lays them (data-model.md, "Document
// files") and the difference committed, its author the member who made the change. A document's body is kept as
// its file holds it, the last version's; a version writes its document's body anew, committed by its authors
// (`Edit:`). Done after the answer, one collection at a time, so the repository always ends as the last state,
// whatever failed before.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import type { App } from '../app.ts'
import { contentOf } from '../content/document-content.ts'
import { fromGitBody, markdown, toGitBody, uniqueNames } from '../content/document-files.ts'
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
    const names = uniqueNames(siblings.map((row) => row.title))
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
    const writing = {
      addressOf: (id: string) => members.find((member) => member.id === id)?.email ?? undefined,
      pathOf: () => undefined,
    }
    const writes: (readonly [string, string])[] = []
    const said: string[] = []
    for (const document of laid) {
      const previous = before.get(document.id) ?? null
      const old = await fileText(repository.dir, previous)
      const row = rows.find((each) => each.id === document.id)
      const fresh = edited?.id === document.id ? edited.content : undefined
      const body =
        fresh !== undefined
          ? toGitBody(fresh, writing)
          : old === undefined || row === undefined
            ? toGitBody(
                contentOf(row ?? { id: document.id, content: null, body: '' }, live),
                writing,
              )
            : bodyOf(old)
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
    for (const row of rows)
      if (row.git_path !== null && !laid.some((each) => each.id === row.id))
        said.push(`Trash: ${row.title}`)
    if (said.length === 0) return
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
      return fromGitBody(bodyOf(text), {
        memberOf: (address) => members.find((member) => member.email === address)?.id,
        attachmentOf: () => undefined,
      })
    },
  }
}
