import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import yauzl from 'yauzl'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, type } from '../test/collab.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

// An archive's file names and texts.
const filesOf = async (zip: Buffer): Promise<Map<string, string>> =>
  new Promise((resolve, reject) => {
    yauzl.fromBuffer(zip, { lazyEntries: true }, (error, archive) => {
      if (error !== null) {
        reject(error)
        return
      }
      const files = new Map<string, string>()
      archive.on('entry', (entry: yauzl.Entry) => {
        archive.openReadStream(entry, (failed, stream) => {
          if (failed !== null) {
            reject(failed)
            return
          }
          const parts: Buffer[] = []
          stream.on('data', (part: Buffer) => {
            parts.push(part)
          })
          stream.on('end', () => {
            files.set(entry.fileName, Buffer.concat(parts).toString('utf8'))
            archive.readEntry()
          })
        })
      })
      archive.on('end', () => {
        resolve(files)
      })
      archive.readEntry()
    })
  })

const setUp = async () => {
  const dataDir = temporary('homelab-git-collection-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  return { ...context, ...(await gitCollection(context, dataDir)) }
}

// Everything else a git collection holds (decision-25 point 8): templates and the description in the database,
// drawing and export as in a database collection, the same rights for every role.
describe('a git collection, as a database one', { timeout: 20_000 }, () => {
  test('a document made from a template is a file holding the template’s text', async () => {
    const { as, call, connect, collection, repository, committed } = await setUp()
    const writer = as('sub-writer')
    const template = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/templates`, {
        title: 'Checklist',
      }),
    )
    const editing = await connect('sub-writer', template)
    type(editing.doc, 'Check the backups.')
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await call(writer, 'POST', `/api/collections/${collection}/documents`, {
      title: 'Monday',
      templateId: template,
    })
    await committed('Create: Monday')
    expect(readFileSync(join(repository, 'docs', 'Monday.md'), 'utf8')).toMatch(
      /\n---\n\nCheck the backups\.$/,
    )
  })

  test('a git document drawn as HTML, and the collection exported from its files', async () => {
    const { as, call, connect, collection, committed, memberId } = await setUp()
    const writer = as('sub-writer')
    const runbook = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Runbook' }),
    )
    const editing = await connect('sub-writer', runbook)
    type(editing.doc, 'Restart the service.')
    // A mention of the writer, as the editor's binding puts it in.
    const asked = new Y.XmlElement('paragraph')
    const mention = new Y.XmlElement('mention')
    mention.setAttribute('id', await memberId('sub-writer'))
    mention.setAttribute('label', 'Writer')
    asked.insert(0, [new Y.XmlText('Ask '), mention])
    editing.doc.getXmlFragment('default').push([asked])
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Runbook')
    const page = await call(writer, 'GET', `/api/documents/${runbook}/export.html`)
    expect(page.statusCode).toBe(200)
    expect(page.body).toContain('Restart the service.')
    expect(page.body).toContain('@Writer')
    // Exported as its file holds it: the mention a link to the member's address (FR-C-01).
    const exported = await call(writer, 'GET', `/api/collections/${collection}/export`)
    expect(exported.statusCode).toBe(200)
    const files = await filesOf(exported.rawPayload)
    expect([...files.keys()]).toEqual(['Runbook.md'])
    expect(files.get('Runbook.md')).toMatch(
      /^---\nid: [0-9a-f-]{36}\ntitle: Runbook\n[\s\S]*\nRestart the service\.\n\nAsk \[@Writer\]\(mailto:writer@example\.test\)$/,
    )
  })

  test('AC-E-05-2 a group mentioned in a git document is the text @ and its name in the file read with git', async () => {
    const { as, call, connect, collection, committed, repository } = await setUp()
    const writer = as('sub-writer')
    const runbook = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Runbook' }),
    )
    const editing = await connect('sub-writer', runbook)
    const asked = new Y.XmlElement('paragraph')
    const mention = new Y.XmlElement('mention')
    mention.setAttribute('id', 'group:Platform team')
    mention.setAttribute('label', 'Platform team')
    asked.insert(0, [new Y.XmlText('Ask '), mention])
    editing.doc.getXmlFragment('default').push([asked])
    await eventually(() => editing.provider.unsyncedChanges === 0)
    editing.provider.destroy()
    await committed('Edit: Runbook')
    expect(readFileSync(join(repository, 'docs', 'Runbook.md'), 'utf8')).toMatch(
      /\n---\n\nAsk @Platform team$/,
    )
  })

  test('every role is answered as in a database collection (NFR-015)', async () => {
    const { as, call, collection: git } = await setUp()
    const admin = as('sub-admin')
    const database = idOf(
      await call(admin, 'POST', '/api/collections', {
        name: 'Plain',
        kind: 'shared',
        roles: [{ right: 'edit', subject: { kind: 'group', name: 'editors' } }],
      }),
    )
    const answers = async (collection: string) => {
      const said: Record<string, number[]> = {}
      for (const account of [
        'sub-outsider',
        'sub-reader',
        'sub-writer',
        'sub-coll-admin',
        'sub-admin',
      ]) {
        const made = await call(as(account), 'POST', `/api/collections/${collection}/documents`, {
          title: `By ${account}`,
        })
        const id = made.statusCode === 200 ? idOf(made) : String(field(made.json(), 'id'))
        said[account] = [
          made.statusCode,
          (await call(as(account), 'GET', `/api/collections/${collection}/documents`)).statusCode,
          (await call(as(account), 'GET', `/api/collections/${collection}/templates`)).statusCode,
          (await call(as(account), 'GET', `/api/collections/${collection}/description`)).statusCode,
          (await call(as(account), 'GET', `/api/collections/${collection}/export`)).statusCode,
          (await call(as(account), 'PUT', `/api/documents/${id}/title`, { title: 'Renamed' }))
            .statusCode,
        ]
      }
      return said
    }
    expect(await answers(git)).toEqual(await answers(database))
  })
})
