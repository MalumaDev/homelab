import { writeFileSync, rmSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { git, gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

const setUp = async () => {
  const dataDir = temporary('homelab-outside-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const found = await gitCollection(context, dataDir)
  const { as, call, connect } = context
  const runbook = idOf(
    await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
      title: 'Runbook',
    }),
  )
  await found.committed('Create: Runbook')
  // Two paragraphs, versioned and committed as the system writes them.
  const writer = await connect('sub-writer', runbook)
  type(writer.doc, 'Restart the service now.')
  type(writer.doc, 'Check the logs.')
  await eventually(() => writer.provider.unsyncedChanges === 0)
  writer.provider.destroy()
  await found.committed('Edit: Runbook')
  const file = join(found.repository, 'docs', 'Runbook.md')
  // The file changed as someone would with a text editor, and committed with git, or not.
  const edit = (change: (text: string) => string) => {
    writeFileSync(file, change(readFileSync(file, 'utf8')))
  }
  const commitOutside = (message: string) => {
    git(found.repository, 'add', '--all')
    git(
      found.repository,
      '-c',
      'user.name=Someone Outside',
      '-c',
      'user.email=outside@example.test',
      'commit',
      '--quiet',
      '--message',
      message,
    )
  }
  const check = async (account: string) =>
    call(as(account), 'POST', `/api/collections/${found.collection}/check`)
  const content = async () =>
    String(field((await call(as('sub-writer'), 'GET', `/api/documents/${runbook}`)).json(), 'body'))
  return { ...context, ...found, runbook, file, edit, commitOutside, check, content }
}

// Changes made to a git collection's files outside the system, brought in (FR-C-06, FR-C-02; decision-25
// points 9 to 11).
describe('changes from outside', { timeout: 20_000 }, () => {
  test('AC-C-02-2 a file changed and committed outside is brought in when its document is opened, as a version', async () => {
    const { db, runbook, edit, commitOutside, connect, content, memberId } = await setUp()
    edit((text) => text.replace('Check the logs.', 'Check the logs twice.'))
    commitOutside('Say twice')
    const reader = await connect('sub-writer', runbook)
    expect(holds(reader.doc, 'Check the logs twice.')).toBe(true)
    expect(await content()).toContain('Check the logs twice.')
    const last = await db
      .selectFrom('versions')
      .select(['content', 'outside'])
      .where('document_id', '=', runbook)
      .orderBy('created_at', 'desc')
      .executeTakeFirstOrThrow()
    expect(last).toMatchObject({ outside: 'Someone Outside <outside@example.test>' })
    expect(last.content).toContain('Check the logs twice.')
    // Its audit entry names the member who brought it in, the only actor the system knows (FR-D-07).
    const entry = await db
      .selectFrom('audit')
      .select('actor_member')
      .where('action', '=', 'document.version')
      .where('target_id', '=', runbook)
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow()
    expect(entry.actor_member).toBe(await memberId('sub-writer'))
  })

  test('a change left uncommitted is committed as made outside, then brought in on "Check now"', async () => {
    const { edit, check, content, repository, subjects } = await setUp()
    edit((text) => text.replace('Restart the service now.', 'Restart the service at once.'))
    expect((await check('sub-writer')).statusCode).toBe(204)
    expect(subjects().split('\n')[0]).toBe('Changes made outside homelab')
    expect(git(repository, 'log', '-1', '--format=%an')).toBe('Outside homelab')
    expect(await content()).toContain('Restart the service at once.')
    expect(git(repository, 'status', '--porcelain')).toBe('')
  })

  test('AC-C-06-1 the same paragraph changed outside and by a member typing: both kept, the overlap recorded and told', async () => {
    const { db, as, call, runbook, edit, commitOutside, connect, check } = await setUp()
    const versionCount = async () =>
      (await db.selectFrom('versions').select('id').where('document_id', '=', runbook).execute())
        .length
    const writer = await connect('sub-writer', runbook)
    // The member changes the first paragraph; outside, the same words and the second paragraph change.
    const first = writer.doc.getXmlFragment('default').get(0)
    if (!(first instanceof Y.XmlElement)) throw new Error('no paragraph')
    const words = first.get(0)
    if (!(words instanceof Y.XmlText)) throw new Error('no text')
    words.delete(20, 4)
    words.insert(20, 'today.')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    edit((text) =>
      text
        .replace('Restart the service now.', 'Restart the service tomorrow.')
        .replace('Check the logs.', 'Check the logs twice.'),
    )
    commitOutside('Tomorrow, twice')
    expect((await check('sub-writer')).statusCode).toBe(204)
    await eventually(() => holds(writer.doc, 'Check the logs twice.'))
    expect(holds(writer.doc, 'Restart the service today.')).toBe(true)
    expect(holds(writer.doc, 'Restart the service tomorrow.')).toBe(true)
    await eventually(() => writer.told.some((message) => message.includes('outside-change')))
    const overlaps = await call(as('sub-writer'), 'GET', `/api/documents/${runbook}/overlaps`)
    expect(overlaps.statusCode).toBe(200)
    expect(overlaps.json()).toMatchObject({
      overlaps: [{ base: [{ type: 'paragraph' }], ours: [{}], theirs: [{}] }],
    })

    // Resolved by the member, keeping theirs: the choice applied in the editor, then the overlap marked
    // resolved, no longer listed, and a version by them.
    const overlap: unknown = field(overlaps.json(), 'overlaps')
    const id = String(field(Array.isArray(overlap) ? overlap[0] : undefined, 'id'))
    writer.doc.getXmlFragment('default').delete(0, 1)
    await eventually(() => writer.provider.unsyncedChanges === 0)
    const versionsBefore = await versionCount()
    expect((await call(as('sub-reader'), 'PUT', `/api/overlaps/${id}/resolved`)).statusCode).toBe(
      404,
    )
    expect((await call(as('sub-writer'), 'PUT', `/api/overlaps/${id}/resolved`)).statusCode).toBe(
      204,
    )
    const after = await call(as('sub-writer'), 'GET', `/api/documents/${runbook}/overlaps`)
    expect(after.json()).toEqual({ overlaps: [] })
    expect(await versionCount()).toBe(versionsBefore + 1)
  })

  test('a new file outside becomes a document, its id written back; a file removed outside sends its document to the trash', async () => {
    const { as, call, collection, repository, runbook, check, committed } = await setUp()
    mkdirSync(join(repository, 'docs'), { recursive: true })
    writeFileSync(join(repository, 'docs', 'Notes.md'), '# Notes\n\nWritten outside.\n')
    rmSync(join(repository, 'docs', 'Runbook.md'))
    expect((await check('sub-writer')).statusCode).toBe(204)
    await committed('Update: Notes')
    expect(readFileSync(join(repository, 'docs', 'Notes.md'), 'utf8')).toMatch(
      /^---\nid: [0-9a-f-]{36}\ntitle: Notes\n/,
    )
    const tree = await call(as('sub-writer'), 'GET', `/api/collections/${collection}/documents`)
    expect(JSON.stringify(tree.json())).toContain('Notes')
    const gone = await call(as('sub-writer'), 'GET', `/api/documents/${runbook}`)
    expect(field(gone.json(), 'status')).toBe('trashed')
  })

  test('"Check now" and a document’s overlaps answer each role as the rule says (NFR-015)', async () => {
    const { as, call, runbook, check } = await setUp()
    const overlapsOf = async (account: string) =>
      call(as(account), 'GET', `/api/documents/${runbook}/overlaps`)
    const expected: Record<string, readonly [number, number]> = {
      'sub-outsider': [404, 404],
      'sub-reader': [404, 404],
      'sub-writer': [204, 200],
      'sub-admin': [204, 200],
    }
    for (const [account, [checked, listed]] of Object.entries(expected))
      expect([
        account,
        (await check(account)).statusCode,
        (await overlapsOf(account)).statusCode,
      ]).toEqual([account, checked, listed])
    expect((await check('')).statusCode).toBe(401)
    expect((await overlapsOf('')).statusCode).toBe(401)
  })
})
