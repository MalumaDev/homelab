import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { collab, eventually } from '../test/collab.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

const setUp = async () => {
  const dataDir = temporary('homelab-git-links-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const found = await gitCollection(context, dataDir)
  const { as, call } = context
  const writer = as('sub-writer')
  const made = async (title: string) => {
    const id = idOf(
      await call(writer, 'POST', `/api/collections/${found.collection}/documents`, { title }),
    )
    await found.committed(`Create: ${title}`)
    return id
  }
  const guide = await made('Guide')
  const setup = await made('Setup')
  const ops = await made('Ops')
  return { ...context, ...found, guide, setup, ops }
}

// A paragraph holding a link, as the editor's binding puts it in.
const linked = (doc: Y.Doc, words: string, href: string): void => {
  const paragraph = new Y.XmlElement('paragraph')
  const text = new Y.XmlText()
  text.insert(0, words, { link: { href } })
  paragraph.insert(0, [text])
  doc.getXmlFragment('default').push([paragraph])
}

// A paragraph holding a link to a document by `@` (FR-F-13), as the editor's binding puts it in.
const atLinked = (doc: Y.Doc, id: string): void => {
  const paragraph = new Y.XmlElement('paragraph')
  const link = new Y.XmlElement('documentLink')
  link.setAttribute('id', id)
  paragraph.insert(0, [link])
  doc.getXmlFragment('default').push([paragraph])
}

// Links between documents in a git collection's files (FR-C-01, FR-B-15, AC-C-01-3; data-model.md).
describe('links between documents in a git collection', { timeout: 20_000 }, () => {
  test('AC-C-01-3 a link to a document and to its heading is a relative link between files, rewritten by a move, followed in a clone', async () => {
    const { as, call, connect, guide, setup, ops, open, repository, committed } = await setUp()
    const editing = await connect('sub-writer', guide)
    linked(editing.doc, 'Setup', `https://kb.example.test/documents/${setup}#install`)
    linked(editing.doc, 'Elsewhere', `https://kb.example.test/documents/${open}`)
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Guide')
    const file = () => readFileSync(join(repository, 'docs', 'Guide.md'), 'utf8')
    expect(file()).toContain('[Setup](Setup.md#install)')
    // A document of another collection keeps the system's address.
    expect(file()).toContain(`[Elsewhere](https://kb.example.test/documents/${open})`)
    expect(file()).not.toContain(setup)

    // Moved under Ops: the same commit rewrites the link to it.
    await call(as('sub-writer'), 'PUT', `/api/documents/${setup}/place`, {
      parentId: ops,
      index: 0,
    })
    await eventually(() => file().includes('[Setup](Ops/Setup.md#install)'), 10_000)
    const clone = join(temporary('homelab-links-clone-'), 'copy')
    execFileSync('git', ['-c', 'core.autocrlf=false', 'clone', '--quiet', repository, clone])
    const cloned = readFileSync(join(clone, 'docs', 'Guide.md'), 'utf8')
    const target = /\[Setup\]\(([^)#]+)#install\)/.exec(cloned)?.[1] ?? ''
    expect(existsSync(join(clone, 'docs', posix.normalize(target)))).toBe(true)
    expect(
      execFileSync('git', ['-C', clone, 'log', '-1', '--name-only', '--format=%s'], {
        encoding: 'utf8',
      }),
    ).toMatch(/docs\/Guide\.md/)
  })

  test('AC-C-01-3 read again from its file, the link opens the document', async () => {
    const { db, connect, guide, setup, committed } = await setUp()
    const editing = await connect('sub-writer', guide)
    linked(editing.doc, 'Setup', `/documents/${setup}`)
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Guide')
    await db.deleteFrom('yjs_state').where('document_id', '=', guide).execute()
    await db
      .updateTable('documents')
      .set({ content: null, body: '' })
      .where('id', '=', guide)
      .execute()
    const again = await connect('sub-writer', guide)
    expect(again.doc.getXmlFragment('default').toJSON()).toContain(`/documents/${setup}`)
  })

  test('AC-F-13-3 a link by @ is a relative path to a document of the repository, the full address to another, each read back as the same link', async () => {
    const { db, connect, guide, setup, open, repository, committed } = await setUp()
    const editing = await connect('sub-writer', guide)
    atLinked(editing.doc, setup)
    atLinked(editing.doc, open)
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Guide')
    const file = readFileSync(join(repository, 'docs', 'Guide.md'), 'utf8')
    expect(file).toContain('[@Setup](Setup.md)')
    // The title of a document of another collection is not written in this repository.
    expect(file).toContain(`[@](https://kb.example.test/documents/${open})`)
    await db.deleteFrom('yjs_state').where('document_id', '=', guide).execute()
    await db
      .updateTable('documents')
      .set({ content: null, body: '' })
      .where('id', '=', guide)
      .execute()
    const again = await connect('sub-writer', guide)
    const read = again.doc.getXmlFragment('default').toJSON()
    expect(read).toContain(`<documentlink id="${setup}"`)
    expect(read).toContain(`<documentlink id="${open}"`)
  })

  test('AC-F-13-3 the linked document renamed, the file linking to it by @ shows its new title and path, in the same commit', async () => {
    const { as, call, connect, guide, setup, repository, committed } = await setUp()
    const editing = await connect('sub-writer', guide)
    atLinked(editing.doc, setup)
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Guide')
    const file = () => readFileSync(join(repository, 'docs', 'Guide.md'), 'utf8')
    expect(file()).toContain('[@Setup](Setup.md)')
    await call(as('sub-writer'), 'PUT', `/api/documents/${setup}/title`, { title: 'Install' })
    // One commit: the renamed file and the file linking to it.
    const last = () =>
      execFileSync('git', ['-C', repository, 'log', '-1', '--name-only', '--format=%s'], {
        encoding: 'utf8',
      })
    await eventually(() => last().includes('docs/Install.md'), 10_000)
    expect(last()).toContain('docs/Guide.md')
    expect(file()).toContain('[@Install](Install.md)')
  })
})
