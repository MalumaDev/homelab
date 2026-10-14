import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { recordVersion } from '../realtime/versions.ts'
import { field } from '../test/app.ts'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { idOf, team } from '../test/team.ts'

const said = (words: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: words }] }],
})

const setUp = async () => {
  const context = await team()
  const { as, call, db, open, memberId } = context
  const writer = await memberId('sub-writer')
  const admin = await memberId('sub-admin')
  // Three versions, a minute apart: by the writer, by both, from outside a git collection's files.
  await recordVersion(db, open, said('First.'), [writer], '2026-10-14T09:00:00.000Z')
  await recordVersion(db, open, said('Second.'), [admin, writer], '2026-10-14T09:01:00.000Z')
  await recordVersion(
    db,
    open,
    said('Third.'),
    [],
    '2026-10-14T09:02:00.000Z',
    'Someone <s@example.test>',
  )
  const list = async (account: string) =>
    call(as(account), 'GET', `/api/documents/${open}/versions`)
  return { ...context, list }
}

// A document's history read (FR-D-03, AC-D-03-1): its versions listed, newest first, and any one opened.
describe('a document’s history', () => {
  test('AC-D-03-1 a reader lists the versions, each with its number, date and authors, and opens one', async () => {
    const { as, call, list } = await setUp()
    const answer = await list('sub-reader')
    expect(answer.statusCode).toBe(200)
    expect(answer.json()).toMatchObject({
      versions: [
        {
          number: 3,
          createdAt: '2026-10-14T09:02:00.000Z',
          authors: [],
          outside: 'Someone <s@example.test>',
        },
        { number: 2, authors: [{ name: 'Admin' }, { name: 'Writer' }], outside: null },
        { number: 1, authors: [{ name: 'Writer' }], restoredFrom: null },
      ],
    })
    const versions: unknown = field(answer.json(), 'versions')
    const first: unknown = Array.isArray(versions) ? versions[2] : undefined
    const opened = await call(
      as('sub-reader'),
      'GET',
      `/api/versions/${String(field(first, 'id'))}`,
    )
    expect(opened.statusCode).toBe(200)
    expect(opened.json()).toMatchObject({ number: 1, content: said('First.') })
  })

  test('the history answers each role as the rule says, a version as its document does (NFR-015)', async () => {
    const { as, call, list, secret, db } = await setUp()
    const expected: Record<string, number> = {
      'sub-outsider': 404,
      'sub-reader': 200,
      'sub-writer': 200,
      'sub-coll-admin': 200,
      'sub-admin': 200,
    }
    for (const [account, status] of Object.entries(expected))
      expect([account, (await list(account)).statusCode]).toEqual([account, status])
    expect((await list('')).statusCode).toBe(401)
    // A version of a document the reader may not read does not exist for them.
    await recordVersion(
      db,
      secret,
      said('Hidden.'),
      [],
      '2026-10-14T09:03:00.000Z',
      'Someone <s@example.test>',
    )
    const hidden = await db
      .selectFrom('versions')
      .select('id')
      .where('document_id', '=', secret)
      .executeTakeFirstOrThrow()
    expect((await call(as('sub-reader'), 'GET', `/api/versions/${hidden.id}`)).statusCode).toBe(404)
    expect((await call(as('sub-writer'), 'GET', `/api/versions/${hidden.id}`)).statusCode).toBe(200)
  })
})

// A version found by its number in a document's history, as an editor reads it.
const versionNumbered = async (
  { as, call }: Pick<Awaited<ReturnType<typeof team>>, 'as' | 'call'>,
  document: string,
  number: number,
) => {
  const versions: unknown = field(
    (await call(as('sub-writer'), 'GET', `/api/documents/${document}/versions`)).json(),
    'versions',
  )
  const found: unknown = Array.isArray(versions)
    ? versions.find((each: unknown) => field(each, 'number') === number)
    : undefined
  return String(field(found, 'id'))
}

// A version restored (FR-D-05, AC-D-05-1): its content made the document's, recorded as a new version.
describe('a version restored', { timeout: 20_000 }, () => {
  test('AC-D-05-1 an editor restores version 1 of three: the content is version 1’s, the history 1 to 4', async () => {
    const context = await setUp()
    const { as, call, list, open } = context
    const first = await versionNumbered(context, open, 1)
    const restored = await call(as('sub-writer'), 'POST', `/api/versions/${first}/restore`)
    expect(restored.statusCode).toBe(200)
    expect(restored.json()).toMatchObject({
      number: 4,
      restoredFrom: 1,
      authors: [{ name: 'Writer' }],
    })
    expect(field((await list('sub-reader')).json(), 'versions')).toMatchObject([
      { number: 4, restoredFrom: 1 },
      { number: 3 },
      { number: 2 },
      { number: 1 },
    ])
    const document = await call(as('sub-reader'), 'GET', `/api/documents/${open}`)
    expect(field(document.json(), 'body')).toBe('First.')
  })

  test('a restore answers each role as the rule says, and none in the trash (NFR-015)', async () => {
    const context = await setUp()
    const { as, call, open } = context
    const first = await versionNumbered(context, open, 1)
    const restore = async (account: string) =>
      (await call(as(account), 'POST', `/api/versions/${first}/restore`)).statusCode
    expect(await restore('')).toBe(401)
    expect(await restore('sub-outsider')).toBe(404)
    expect(await restore('sub-reader')).toBe(403)
    expect(await restore('sub-writer')).toBe(200)
    expect(await restore('sub-coll-admin')).toBe(200)
    expect(await restore('sub-admin')).toBe(200)
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'trashed' })
    expect(await restore('sub-writer')).toBe(403)
  })

  test('AC-D-05-1 a document open in real time: everyone sees version 1 again, what was typed since kept as a version', async () => {
    const context = await collab()
    const { as, call, connect, db, open, memberId } = context
    await recordVersion(
      db,
      open,
      said('First.'),
      [await memberId('sub-writer')],
      '2026-10-14T09:00:00.000Z',
    )
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'typed since')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    const reader = await connect('sub-reader', open)
    await eventually(() => holds(reader.doc, 'typed since'))
    const first = await versionNumbered(context, open, 1)
    expect(
      (await call(as('sub-admin'), 'POST', `/api/versions/${first}/restore`)).json(),
    ).toMatchObject({
      number: 3,
      restoredFrom: 1,
    })
    await eventually(() => holds(reader.doc, 'First.') && !holds(reader.doc, 'typed since'))
    const versions = await db
      .selectFrom('versions')
      .select('content')
      .where('document_id', '=', open)
      .orderBy('created_at')
      .execute()
    expect(versions.map((each) => each.content.includes('typed since'))).toEqual([
      false,
      true,
      false,
    ])
  })

  test('AC-D-05-1 in a git collection the restore is a commit', async () => {
    const dataDir = temporary('homelab-git-restore-')
    const context = await collab({ HOMELAB_DATA_DIR: dataDir })
    const { as, call, connect } = context
    const found = await gitCollection(context, dataDir)
    const runbook = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
        title: 'Runbook',
      }),
    )
    await found.committed('Create: Runbook')
    for (const words of ['the first', 'the second']) {
      const writer = await connect('sub-writer', runbook)
      type(writer.doc, words)
      await eventually(() => writer.provider.unsyncedChanges === 0)
      writer.provider.destroy()
      await found.committed('Edit: Runbook')
      await eventually(
        async () =>
          (
            await context.db
              .selectFrom('versions')
              .select('id')
              .where('document_id', '=', runbook)
              .execute()
          ).length === (words === 'the first' ? 1 : 2),
      )
    }
    const first = await versionNumbered(context, runbook, 1)
    expect(
      (await call(as('sub-writer'), 'POST', `/api/versions/${first}/restore`)).statusCode,
    ).toBe(200)
    await found.committed('Restore: Runbook (version 1)')
    expect(readFileSync(join(found.repository, 'docs', 'Runbook.md'), 'utf8')).not.toContain(
      'the second',
    )
  })
})

// The history follows the document (FR-D-06, AC-D-06-1): versions are the document's, wherever it goes.
describe('the history after a rename and a move', { timeout: 20_000 }, () => {
  test('AC-D-06-1 in a database collection every version is still there', async () => {
    const { as, call, list, open, team: collection } = await setUp()
    const parent = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
        title: 'Parent',
      }),
    )
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/title`, { title: 'Renamed' })
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/place`, {
      parentId: parent,
      index: 0,
    })
    expect(field((await list('sub-reader')).json(), 'versions')).toMatchObject([
      { number: 3 },
      { number: 2 },
      { number: 1 },
    ])
  })

  test('AC-D-06-1 in a git collection every version is still there, and the file moved with it', async () => {
    const dataDir = temporary('homelab-git-history-')
    const context = await collab({ HOMELAB_DATA_DIR: dataDir })
    const { as, call, connect } = context
    const found = await gitCollection(context, dataDir)
    const create = async (title: string) =>
      idOf(
        await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
          title,
        }),
      )
    const runbook = await create('Runbook')
    await found.committed('Create: Runbook')
    for (const words of ['the first', 'the second']) {
      const writer = await connect('sub-writer', runbook)
      type(writer.doc, words)
      await eventually(() => writer.provider.unsyncedChanges === 0)
      writer.provider.destroy()
      await found.committed('Edit: Runbook')
    }
    const parent = await create('Handbook')
    await found.committed('Create: Handbook')
    await call(as('sub-writer'), 'PUT', `/api/documents/${runbook}/title`, { title: 'Playbook' })
    await found.committed('Rename: Playbook')
    await call(as('sub-writer'), 'PUT', `/api/documents/${runbook}/place`, {
      parentId: parent,
      index: 0,
    })
    // The move commits the parent too (`Update: Handbook and 1 more`): its file is what tells.
    const moved = join(found.repository, 'docs', 'Handbook', 'Playbook.md')
    await eventually(() => existsSync(moved), 10_000)
    const versions: unknown = field(
      (await call(as('sub-writer'), 'GET', `/api/documents/${runbook}/versions`)).json(),
      'versions',
    )
    expect(versions).toMatchObject([{ number: 2 }, { number: 1 }])
    expect(readFileSync(moved, 'utf8')).toContain('the second')
  })
})
