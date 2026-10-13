import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, holds } from '../test/collab.ts'
import { filesOf, gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
])
const pdf = Buffer.from('%PDF-1.7\n%âãÏÓ\n1 0 obj\n')

const setUp = async () => {
  const dataDir = temporary('homelab-git-attachments-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const { as, call, server } = context
  const found = await gitCollection(context, dataDir)
  const writer = as('sub-writer')
  const guide = idOf(
    await call(writer, 'POST', `/api/collections/${found.collection}/documents`, {
      title: 'Guide',
    }),
  )
  await found.committed('Create: Guide')
  const setup = idOf(
    await call(writer, 'POST', `/api/documents/${guide}/documents`, { title: 'Setup' }),
  )
  await found.committed('Create: Setup')
  const uploaded = async (document: string, name: string, bytes: Buffer) =>
    String(
      field(
        (
          await server.inject({
            method: 'PUT',
            url: `/api/documents/${document}/attachments?name=${encodeURIComponent(name)}`,
            cookies: { homelab_session: writer },
            headers: { 'content-type': 'application/octet-stream' },
            payload: bytes,
          })
        ).json(),
        'id',
      ),
    )
  return { ...context, ...found, setup, uploaded }
}

// An image and a file as the editor's binding puts them in a document.
const attach = (doc: Y.Doc, image: string, file: string): void => {
  const shown = new Y.XmlElement('image')
  shown.setAttribute('attachmentId', image)
  shown.setAttribute('alt', 'Chart')
  const offered = new Y.XmlElement('attachment')
  offered.setAttribute('attachmentId', file)
  offered.setAttribute('name', 'Notes.pdf')
  doc.getXmlFragment('default').push([shown, offered])
}

// Attachments of a git collection's documents in its repository (FR-B-02, AC-B-02-2; decision-25 point 7).
describe('attachments in a git collection', { timeout: 20_000 }, () => {
  test('AC-B-02-2 an image and a file of a git document are files of the cloned repository, linked from it', async () => {
    const { as, call, connect, setup, uploaded, repository, committed } = await setUp()
    const image = await uploaded(setup, 'chart.png', png)
    const file = await uploaded(setup, 'Notes.pdf', pdf)
    const writer = await connect('sub-writer', setup)
    attach(writer.doc, image, file)
    await eventually(() => writer.provider.unsyncedChanges === 0)
    writer.provider.destroy()
    await committed('Edit: Setup')

    const clone = join(temporary('homelab-clone-'), 'copy')
    execFileSync('git', ['-c', 'core.autocrlf=false', 'clone', '--quiet', repository, clone])
    expect(filesOf(clone)).toEqual([
      'docs/Guide.md',
      'docs/Guide/Setup.md',
      'docs/assets/Notes.pdf',
      'docs/assets/chart.png',
    ])
    expect(readFileSync(join(clone, 'docs', 'assets', 'chart.png'))).toEqual(png)
    expect(readFileSync(join(clone, 'docs', 'Guide', 'Setup.md'), 'utf8')).toMatch(
      /\n!\[Chart\]\(\.\.\/assets\/chart\.png\)\n\n\[Notes\.pdf\]\(\.\.\/assets\/Notes\.pdf\)$/,
    )

    // Moved to the top level, its links follow it (decision-25 point 7).
    await call(as('sub-writer'), 'PUT', `/api/documents/${setup}/place`, {
      parentId: null,
      index: 1,
    })
    await committed('Move: Setup')
    expect(readFileSync(join(repository, 'docs', 'Setup.md'), 'utf8')).toMatch(
      /\n!\[Chart\]\(assets\/chart\.png\)\n\n\[Notes\.pdf\]\(assets\/Notes\.pdf\)$/,
    )
  })

  test('AC-B-02-2 opened again from its file, a git document holds its attachments; one no file refers to is removed', async () => {
    const { db, connect, setup, uploaded, repository, committed } = await setUp()
    const image = await uploaded(setup, 'chart.png', png)
    const file = await uploaded(setup, 'Notes.pdf', pdf)
    const writer = await connect('sub-writer', setup)
    attach(writer.doc, image, file)
    await eventually(() => writer.provider.unsyncedChanges === 0)
    writer.provider.destroy()
    await committed('Edit: Setup')
    await db.deleteFrom('yjs_state').where('document_id', '=', setup).execute()
    await db
      .updateTable('documents')
      .set({ content: null, body: '' })
      .where('id', '=', setup)
      .execute()

    const again = await connect('sub-writer', setup)
    expect(holds(again.doc, image)).toBe(true)
    expect(holds(again.doc, file)).toBe(true)
    // The file taken out of the text: at the next version it is gone from the repository.
    const fragment = again.doc.getXmlFragment('default')
    fragment.delete(fragment.length - 1, 1)
    await eventually(() => again.provider.unsyncedChanges === 0)
    again.provider.destroy()
    await eventually(() => !filesOf(repository).includes('docs/assets/Notes.pdf'), 10_000)
    expect(filesOf(repository)).toContain('docs/assets/chart.png')
  })
})
