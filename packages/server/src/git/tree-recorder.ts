// A git collection's tree kept in its repository (FR-B-02, AC-B-02-1; decision-25 points 5 to 7): after any
// change to it, the files are laid out again from the database as the export lays them (data-model.md, "Document
// files") and the difference committed, its author the member who made the change. A document's body is kept as
// its file holds it, the last version's; a version writes its document's body anew, committed by its authors
// (`Edit:`). Attachments are files of `<folder>/assets/` (`docs/assets/` unless a binding names another folder), each written by the first commit that links it and removed
// by the one that drops its last link (decision-25 point 7). Before anything is laid out, what changed in the
// repository outside the system is brought in (decision-25 point 9): each changed file merged into its document,
// open or stored, as a version named after who made it; a new file a new document; a removed file's document to
// the trash. Done after the answer, one collection at a time, so the repository always ends as the last state,
// whatever failed before.
import { randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join, posix } from 'node:path'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { errorResponse } from '@homelab/contract/errors'
import { overlaps as overlapList } from '@homelab/contract/overlaps'
import { z } from 'zod'
import { collectionOf, documentAt } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { contentOf } from '../content/document-content.ts'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import {
  documentLinkOf,
  fileLink,
  fileName,
  fileOf,
  fromGitBody,
  linkName,
  markdown,
  parseFile,
  retitleLinks,
  rewriteLinks,
  toGitBody,
  uniqueNames,
} from '../content/document-files.ts'
import { iconOf } from '../content/icons.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent, MergeInto } from '../realtime/realtime.ts'
import { recordVersion } from '../realtime/versions.ts'
import type { DB } from '../storage/database-types.ts'
import type { GitStore, Person, Remote, Repository } from './git-store.ts'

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
const layout = async (db: Kysely<DB>, collectionId: string, root: string) => {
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
  place(null, `${root}/`)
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

// Where a document's links to `<folder>/assets/` start from its file: `assets/` beside a top-level one, one `../`
// more for each folder below.
const assetsFrom = (path: string, root: string): string =>
  `${'../'.repeat(path.split('/').length - root.split('/').length - 1)}assets/`
const assetLink = /\]\((?:\.\.\/)*assets\/([^)\s]+)\)/g

// A body's links to the attachments made relative to where its file now is.
const relinked = (body: string, path: string, root: string): string =>
  body.replaceAll(assetLink, (_link, file: string) => `](${assetsFrom(path, root)}${file})`)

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
  // A version committed, by its authors in the order of their first change (FR-D-01); a restore with its own
  // subject (FR-D-05).
  readonly version: (
    documentId: string,
    content: JSONContent,
    authors: readonly string[],
    subject?: string,
  ) => void
  // A git document as its file holds it; nothing for a document with no file.
  readonly fromFile: (documentId: string) => Promise<JSONContent | undefined>
  // What changed outside a git document's collection brought in, before the document is opened.
  readonly bringIn: (documentId: string, member: Member) => Promise<void>
  // Once every commit asked for is made, for an orderly stop (AC-NFR-030-2).
  readonly drain: () => Promise<void>
  // The collection synced with a remote branch (FR-G-02, FR-G-03; decision-28 points 2 to 4): its documents moved
  // to `folder` if they are elsewhere; what the branch brings merged into them; the files laid out; the two
  // histories joined by one commit; pushed. Whether anything was pushed.
  readonly sync: (
    collectionId: string,
    remote: Remote,
    folder: string,
    by: Actor,
  ) => Promise<boolean>
  // Told of each commit a version or a change of the tree made, with the member who made it (FR-G-02).
  readonly onRecorded: (listener: (collectionId: string, memberId: string) => Promise<void>) => void
}

// The member a sync acts for: their name and address author what it commits.
export interface Actor {
  readonly id: string
  readonly name: string
  readonly email: string | null
}

const byId = z.object({ id: z.string() })

const person = (member: Member): Person => ({ name: member.name, email: member.email ?? '' })

export const registerTreeRecorder = (
  app: App,
  db: Kysely<DB>,
  git: Readonly<GitStore>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  live: LiveContent,
  // Where attachments' bytes are kept (decision-22).
  attachments: string,
  mergeInto: MergeInto,
  now: () => Date,
  versionNow: (documentId: string, member: string) => Promise<void>,
  // The system's public address, whose document addresses become links between files (FR-C-01).
  origin: string,
): GitDocuments => {
  // A file's links to the collection's documents made addresses in the system, by the files they name; a full
  // address the system's own, from the root.
  const linksIn = async (collectionId: string, path: string, body: string): Promise<string> => {
    const files = await db
      .selectFrom('documents')
      .select(['id', 'git_path'])
      .where('collection_id', '=', collectionId)
      .where('git_path', 'is not', null)
      .execute()
    return rewriteLinks(body, (destination) => {
      const address = documentLinkOf(destination, origin)
      if (address !== undefined) return `/documents/${address.id}${address.fragment}`
      const named = fileOf(path, destination)
      const found =
        named === undefined ? undefined : files.find((each) => each.git_path === named.path)
      return found === undefined || named === undefined
        ? undefined
        : `/documents/${found.id}${named.fragment}`
    })
  }

  // How a file at a path reads back: members by their address, attachments by their path.
  const readingFor = async (path: string) => {
    const members = await db.selectFrom('members').select(['id', 'email']).execute()
    const assets = await db
      .selectFrom('attachments')
      .select(['id', 'git_path'])
      .where('git_path', 'is not', null)
      .execute()
    const folderOf = posix.dirname(path)
    return {
      memberOf: (address: string) => members.find((member) => member.email === address)?.id,
      attachmentOf: (src: string) => {
        const found = posix.normalize(posix.join(folderOf, decodeURIComponent(src)))
        return assets.find((asset) => asset.git_path === found)?.id
      },
    }
  }

  // The changes a commit `to` brings to the collection's folder since `from` merged into its documents, each file's
  // text as `read` gives it: a file changed merged into its document, a new one a new document, one removed its
  // document in the trash (FR-C-06). The documents touched.
  // ponytail: one version per document for all the commits found, named after the last one's author.
  const absorb = async (
    collectionId: string,
    root: string,
    repository: Repository,
    from: string,
    to: string,
    read: (path: string) => Promise<string | undefined>,
    by: string,
  ): Promise<Set<string>> => {
    const touched = new Set<string>()
    const outside = await repository.authorOf(to)
    const at = now().toISOString()
    const rows = await db
      .selectFrom('documents')
      .select(['id', 'parent_id', 'title', 'status', 'git_path'])
      .where('collection_id', '=', collectionId)
      .where('template', '=', 0)
      .execute()
    for (const change of await repository.changedSince(from, to, root)) {
      if (!change.path.endsWith('.md') || change.path.startsWith(`${root}/assets/`)) continue
      if (change.status === 'D') {
        const gone = rows.find((row) => row.git_path === change.path && row.status !== 'trashed')
        if (gone === undefined) continue
        await db
          .updateTable('documents')
          .set({ status: 'trashed', status_changed_at: at })
          .where('id', '=', gone.id)
          .execute()
        touched.add(gone.id)
        continue
      }
      const text = await read(change.path)
      // A file that cannot be read is left as it is, for whoever wrote it to mend.
      const parsed =
        text === undefined ? undefined : parseFile(text, posix.basename(change.path, '.md'))
      if (parsed === undefined) continue
      const theirs = fromGitBody(
        await linksIn(collectionId, change.path, parsed.body),
        await readingFor(change.path),
      )
      const row = rows.find((each) => each.id === parsed.fields.id)
      if (row !== undefined) {
        const was = await repository.fileAt(from, change.from ?? change.path)
        const base =
          was === undefined
            ? { type: 'doc', content: [] }
            : fromGitBody(
                await linksIn(collectionId, change.from ?? change.path, bodyOf(was)),
                await readingFor(change.from ?? change.path),
              )
        const merged = await mergeInto(row.id, base, theirs)
        await recordVersion(db, row.id, merged.document, [], at, outside, by)
        for (const overlap of merged.overlaps)
          await db
            .insertInto('overlaps')
            .values({
              id: randomUUID(),
              document_id: row.id,
              commit: to,
              base: JSON.stringify(overlap.base),
              ours: JSON.stringify(overlap.ours),
              theirs: JSON.stringify(overlap.theirs),
              created_at: at,
            })
            .execute()
        touched.add(row.id)
        continue
      }
      // A new file: a new document where its folder says, its identifier written back by the next commit.
      const parent = rows.find((each) => each.git_path === `${posix.dirname(change.path)}.md`)
      const siblings = rows.filter((each) => each.parent_id === (parent?.id ?? null)).length
      const id = randomUUID()
      await db
        .insertInto('documents')
        .values({
          id,
          collection_id: collectionId,
          parent_id: parent?.id ?? null,
          title: parsed.fields.title,
          position: siblings,
          created_by: by,
          created_at: at,
          updated_at: at,
          content: JSON.stringify(theirs),
          git_path: change.path,
        })
        .execute()
      touched.add(id)
    }
    return touched
  }

  // What changed in the repository since the system's last commit, brought in; the documents it touched.
  const bringIn = async (
    collectionId: string,
    by: string,
  ): Promise<{ readonly touched: ReadonlySet<string>; readonly head: string | null }> => {
    const collection = await db
      .selectFrom('collections')
      .select(['storage', 'git_head', 'git_folder'])
      .where('id', '=', collectionId)
      .executeTakeFirst()
    const known = collection?.git_head ?? null
    if (collection?.storage !== 'git' || known === null) return { touched: new Set(), head: known }
    const repository = git.open(collectionId)
    await repository.commitWorkingTree(
      { name: 'Outside homelab', email: '' },
      'Changes made outside homelab',
    )
    const head = await repository.head()
    if (head === known) return { touched: new Set(), head }
    const touched = await absorb(
      collectionId,
      collection.git_folder,
      repository,
      known,
      head,
      async (path) => fileText(repository.dir, path),
      by,
    )
    await db
      .updateTable('collections')
      .set({ git_head: head })
      .where('id', '=', collectionId)
      .execute()
    return { touched, head }
  }

  // ponytail: the whole tree laid out again on every change; per-document writes if collections grow past
  // thousands of documents.
  const record = async (
    collectionId: string,
    authors: readonly Person[],
    by: string,
    version?: {
      readonly id: string
      readonly content: JSONContent
      readonly subject?: string | undefined
    },
  ) => {
    const collection = await db
      .selectFrom('collections')
      .select(['storage', 'git_folder'])
      .where('id', '=', collectionId)
      .executeTakeFirst()
    if (collection?.storage !== 'git') return
    const root = collection.git_folder
    const brought = await bringIn(collectionId, by)
    // A version of a document a change from outside was just merged into is taken again, merged.
    const current =
      version === undefined || !brought.touched.has(version.id)
        ? undefined
        : await db
            .selectFrom('documents')
            .select(['id', 'content', 'body'])
            .where('id', '=', version.id)
            .executeTakeFirst()
    const edited =
      current === undefined
        ? version
        : { id: current.id, content: contentOf(current, live), subject: version?.subject }
    const repository = git.open(collectionId)
    const { rows, laid } = await layout(db, collectionId, root)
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
    const onDisk = await filesIn(join(repository.dir, root, 'assets'))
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
      const path = `${root}/assets/${assetName(row.name, taken)}`
      assets.set(id, { ...row, git_path: path })
      assigned.set(id, path)
      return path
    }
    const writingFor = (path: string) => ({
      addressOf: (id: string) => members.find((member) => member.id === id)?.email ?? undefined,
      titleOf: (id: string) => laid.find((each) => each.id === id)?.title,
      pathOf: (id: string) => {
        const found = assetPath(id)
        return found === undefined
          ? undefined
          : `${assetsFrom(path, root)}${linkName(posix.basename(found))}`
      },
    })
    // Where each document is laid out now, and which one each file was: links between them follow (FR-B-15).
    const laidPath = new Map(laid.map((each) => [each.id, each.path]))
    const wasAt = new Map(
      rows.flatMap((each) => (each.git_path === null ? [] : [[each.git_path, each.id] as const])),
    )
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
            : relinked(bodyOf(old), document.path, root)
      const linkedBody = rewriteLinks(body, (destination) => {
        const address = documentLinkOf(destination, origin)
        // A document the repository does not hold is its full address (AC-F-13-3).
        if (address !== undefined) {
          const target = laidPath.get(address.id)
          return target === undefined
            ? `${origin}/documents/${address.id}${address.fragment}`
            : `${fileLink(document.path, target)}${address.fragment}`
        }
        const named = previous === null ? undefined : fileOf(previous, destination)
        const id = named === undefined ? undefined : wasAt.get(named.path)
        const target = id === undefined ? undefined : laidPath.get(id)
        return target === undefined || named === undefined
          ? undefined
          : `${fileLink(document.path, target)}${named.fragment}`
      })
      // A link by "@" to a document of the repository shows its title as it is now (AC-F-13-3).
      const titledBody = retitleLinks(linkedBody, (destination) => {
        const named = fileOf(document.path, destination)
        return named === undefined
          ? undefined
          : laid.find((each) => each.path === named.path)?.title
      })
      const text = document.text(titledBody)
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
        said.push(
          fresh === undefined
            ? `Update: ${document.title}`
            : (edited?.subject ?? `Edit: ${document.title}`),
        )
    }
    const kept = new Set(laid.map((each) => each.path))
    // Files no longer laid out, and still there: one removed outside is already gone from the repository.
    const removes: string[] = []
    for (const row of rows)
      if (
        row.git_path !== null &&
        !kept.has(row.git_path) &&
        (await fileText(repository.dir, row.git_path)) !== undefined
      )
        removes.push(row.git_path)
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
    for (const file of onDisk) if (!linkedTo.has(file)) removes.push(`${root}/assets/${file}`)
    for (const row of rows)
      if (
        row.git_path !== null &&
        !laid.some((each) => each.id === row.id) &&
        (await fileText(repository.dir, row.git_path)) !== undefined
      )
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
      // The last commit known only when nothing came from outside between the one brought in and ours; else
      // the next bring-in looks again, and our own changes merge with themselves, changing nothing.
      if (head !== undefined && (await repository.parentOf(head)) === brought.head)
        await trx
          .updateTable('collections')
          .set({ git_head: head })
          .where('id', '=', collectionId)
          .execute()
    })
  }

  // One collection at a time: each record reads the tree as it is when its turn comes.
  const queues = new Map<string, Promise<void>>()
  const queued = async (collectionId: string, work: () => Promise<void>): Promise<void> => {
    const result = (queues.get(collectionId) ?? Promise.resolve()).then(work)
    queues.set(
      collectionId,
      result.catch((error: unknown) => {
        app.log.error({ err: error }, 'a git collection’s tree was not committed')
      }),
    )
    return result
  }
  // Work asked for and not yet done, for an orderly stop to wait for.
  const pending = new Set<Promise<unknown>>()
  const track = (work: Promise<unknown>) => {
    const settled = work.then(
      () => undefined,
      () => undefined,
    )
    pending.add(settled)
    void settled.then(() => pending.delete(settled))
  }
  // Queued without waiting: a failure is logged by the queue.
  const later = (collectionId: string, work: () => Promise<void>) => {
    track(queued(collectionId, work))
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
    later(collectionId, async () => {
      await record(collectionId, [person(member)], member.id)
      told(collectionId, member.id)
    })
  })

  // "Check now": what changed outside the collection brought in at once (decision-25 point 9).
  app.post(
    '/api/collections/:id/check',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const place = await collectionOf(db, request.params.id)
      const rights = place === undefined ? undefined : collectionRights(member, place)
      if (rights === undefined || !rights.read) throw httpError(404, 'no such collection')
      await queued(request.params.id, async () =>
        record(request.params.id, [person(member)], member.id),
      )
      return reply.code(204).send(null)
    },
  )

  // An overlap resolved by an editor of its document, whose choice the editor applied: a version (decision-25
  // point 11).
  app.put(
    '/api/overlaps/:id/resolved',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const overlap = await db
        .selectFrom('overlaps')
        .select('document_id')
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      const found =
        overlap === undefined ? undefined : await documentAt(db, member, overlap.document_id)
      if (overlap === undefined || found === undefined) throw httpError(404, 'no such overlap')
      if (!found.rights.edit) throw httpError(403, 'only an editor resolves an overlap')
      await db
        .updateTable('overlaps')
        .set({ resolved_at: now().toISOString() })
        .where('id', '=', request.params.id)
        .execute()
      await versionNow(overlap.document_id, member.id)
      return reply.code(204).send(null)
    },
  )

  // A document's overlaps not yet resolved, for whoever may read it (decision-25 point 11).
  app.get(
    '/api/documents/:id/overlaps',
    { schema: { params: byId, response: { 200: overlapList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      if ((await documentAt(db, member, request.params.id)) === undefined)
        throw httpError(404, 'no such document')
      const rows = await db
        .selectFrom('overlaps')
        .selectAll()
        .where('document_id', '=', request.params.id)
        .where('resolved_at', 'is', null)
        .orderBy('created_at')
        .execute()
      return {
        overlaps: rows.map((row) => ({
          id: row.id,
          commit: row.commit,
          base: z.array(z.looseObject({ type: z.string() })).parse(JSON.parse(row.base)),
          ours: z.array(z.looseObject({ type: z.string() })).parse(JSON.parse(row.ours)),
          theirs: z.array(z.looseObject({ type: z.string() })).parse(JSON.parse(row.theirs)),
          createdAt: row.created_at,
        })),
      }
    },
  )

  // Told after each commit a member's change or version made, outside the queue's turn that made it.
  // What they do is waited for by an orderly stop, as the commits are.
  const listeners = new Set<(collectionId: string, memberId: string) => Promise<void>>()
  const told = (collectionId: string, memberId: string) => {
    for (const listener of listeners) track(listener(collectionId, memberId))
  }

  const sync = async (collectionId: string, remote: Remote, into: string, by: Actor) => {
    let pushed = false
    await queued(collectionId, async () => {
      const author = { name: by.name, email: by.email ?? '' }
      const repository = git.open(collectionId)
      const { git_folder: was } = await db
        .selectFrom('collections')
        .select('git_folder')
        .where('id', '=', collectionId)
        .executeTakeFirstOrThrow()
      if (was !== into) {
        // The files laid out where they are, then the into renamed by one commit, and every path with it.
        await record(collectionId, [author], by.id)
        const moved = await repository.moveFolder(was, into, author)
        const renamed = sql<string>`${into} || substr(git_path, ${was.length + 1})`
        await db.transaction().execute(async (trx) => {
          await trx
            .updateTable('documents')
            .set({ git_path: renamed })
            .where('collection_id', '=', collectionId)
            .where('git_path', 'like', `${was}/%`)
            .execute()
          await trx
            .updateTable('attachments')
            .set({ git_path: renamed })
            .where('git_path', 'like', `${was}/%`)
            .where('document_id', 'in', (inner) =>
              inner.selectFrom('documents').select('id').where('collection_id', '=', collectionId),
            )
            .execute()
          await trx
            .updateTable('collections')
            .set({ git_folder: into, ...(moved === undefined ? {} : { git_head: moved }) })
            .where('id', '=', collectionId)
            .execute()
        })
      }
      const theirs = await repository.fetch(remote)
      if (theirs !== undefined && !(await repository.contains(await repository.head(), theirs))) {
        const base = await repository.base(await repository.head(), theirs)
        await absorb(
          collectionId,
          into,
          repository,
          base,
          theirs,
          async (path) => repository.fileAt(theirs, path),
          by.id,
        )
      }
      await record(collectionId, [author], by.id)
      const head = await repository.joined(theirs, into)
      await db
        .updateTable('collections')
        .set({ git_head: head })
        .where('id', '=', collectionId)
        .execute()
      if (head !== theirs) {
        await repository.push(remote)
        pushed = true
      }
    })
    return pushed
  }

  const placeOf = async (documentId: string) =>
    db
      .selectFrom('documents')
      .select(['collection_id', 'git_path'])
      .where('id', '=', documentId)
      .executeTakeFirst()

  return {
    sync,
    onRecorded: (listener) => {
      listeners.add(listener)
    },
    drain: async () => {
      while (pending.size > 0) await Promise.all(pending)
    },
    version: (documentId, content, authors, subject) => {
      const asked = placeOf(documentId).then(
        (found) => {
          if (found === undefined) return
          later(found.collection_id, async () => {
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
            await record(found.collection_id, people, authors[0] ?? '', {
              id: documentId,
              content,
              subject,
            })
            told(found.collection_id, authors[0] ?? '')
          })
        },
        (error: unknown) => {
          app.log.error({ err: error }, 'a git document’s version was not committed')
        },
      )
      track(asked)
    },
    fromFile: async (documentId) => {
      const found = await placeOf(documentId)
      if (found?.git_path == null) return undefined
      const text = await fileText(git.open(found.collection_id).dir, found.git_path)
      if (text === undefined) return undefined
      return fromGitBody(
        await linksIn(found.collection_id, found.git_path, bodyOf(text)),
        await readingFor(found.git_path),
      )
    },
    bringIn: async (documentId, member) => {
      const found = await placeOf(documentId)
      if (found === undefined) return
      await queued(found.collection_id, async () =>
        record(found.collection_id, [person(member)], member.id),
      )
    },
  }
}
