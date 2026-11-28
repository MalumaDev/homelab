import { buffer } from 'node:stream/consumers'
import { describe, expect, test } from 'vitest'
import yauzl from 'yauzl'
import yazl from 'yazl'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// An archive's files by name, as text.
const filesOf = async (zip: Buffer): Promise<Map<string, string>> =>
  new Promise((resolve, reject) => {
    yauzl.fromBuffer(zip, { lazyEntries: true }, (error, archive) => {
      if (error !== null) {
        reject(error)
        return
      }
      const files = new Map<string, string>()
      archive.on('entry', (entry: yauzl.Entry) => {
        if (entry.fileName.endsWith('/')) {
          archive.readEntry()
          return
        }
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

// An archive made by hand, each file with its text.
const zipOf = async (files: Readonly<Record<string, string>>): Promise<Buffer> => {
  const zip = new yazl.ZipFile()
  for (const [name, text] of Object.entries(files)) zip.addBuffer(Buffer.from(text), name)
  zip.end()
  return buffer(zip.outputStream)
}

// The files without their identifiers.
const withoutIds = (all: ReadonlyMap<string, string>) =>
  new Map([...all].map(([name, text]) => [name, text.replace(/^id: .*\n/m, '')]))

const page = (title: string, extra = '') => `---\ntitle: ${title}\n${extra}---\n\nAbout ${title}.\n`

const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  const context = await team(settings)
  const { as, call, server } = context
  const exported = async (account: string, collection: string) => {
    const response = await server.inject({
      method: 'GET',
      url: `/api/collections/${collection}/export`,
      cookies: { homelab_session: as(account) },
    })
    return {
      response,
      files:
        response.statusCode === 200
          ? await filesOf(response.rawPayload)
          : new Map<string, string>(),
    }
  }
  const imported = async (account: string, collection: string, zip: Buffer) =>
    server.inject({
      method: 'POST',
      url: `/api/collections/${collection}/import`,
      cookies: { homelab_session: as(account) },
      headers: { 'content-type': 'application/zip' },
      payload: zip,
    })
  const titles = async (account: string, collection: string) => {
    const list = field(
      (await call(as(account), 'GET', `/api/collections/${collection}/documents`)).json(),
      'documents',
    )
    return Array.isArray(list) ? list.map((each: unknown) => field(each, 'title')) : []
  }
  const child = async (account: string, parent: string, title: string) =>
    idOf(await call(as(account), 'POST', `/api/documents/${parent}/documents`, { title }))
  return { ...context, exported, imported, titles, child }
}

// Exporting and importing a collection (FR-B-13, FR-B-14, NFR-017, decision-19).
describe('export and import', () => {
  test('AC-B-13-1 the export holds what the member reads, in the tree’s folders, and nothing they may not read or from the trash', async () => {
    const { as, call, team: collection, open, exported, child } = await setUp()
    const below = await child('sub-writer', open, 'Below')
    const binned = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
        title: 'Binned',
      }),
    )
    await call(as('sub-writer'), 'PUT', `/api/documents/${binned}/status`, { status: 'trashed' })
    const { response, files } = await exported('sub-reader', collection)
    expect(response.headers['content-type']).toBe('application/zip')
    // Named after the collection and the day, for browsers that read only the plain name too.
    expect(response.headers['content-disposition']).toMatch(
      /^attachment; filename="Team \d{4}-\d{2}-\d{2}\.zip"; filename\*=UTF-8''Team%20/,
    )
    expect([...files.keys()].toSorted()).toEqual(['Open.md', 'Open/Below.md'])
    expect(files.get('Open/Below.md')).toContain(`id: ${below}`)
    expect(files.get('Open/Below.md')).toContain('title: Below')
  })

  test('AC-A-11-1 a document the member may not read is not in their export, but is in an editor’s', async () => {
    const { team: collection, exported } = await setUp()
    expect([...(await exported('sub-reader', collection)).files.keys()]).not.toContain('Secret.md')
    expect([...(await exported('sub-writer', collection)).files.keys()]).toContain('Secret.md')
  })

  test('AC-B-08-1 a document deleted from the trash is in no export', async () => {
    const { as, call, team: collection, open, exported } = await setUp()
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'trashed' })
    await call(as('sub-writer'), 'DELETE', `/api/documents/${open}`)
    expect([...(await exported('sub-writer', collection)).files.keys()]).toEqual(['Secret.md'])
  })

  test('AC-B-14-1 an export imported into an empty collection gives the same documents, tree and metadata', async () => {
    const { as, call, team: collection, open, exported, imported, child } = await setUp()
    const below = await child('sub-writer', open, 'Below')
    await call(as('sub-writer'), 'PUT', `/api/documents/${below}/tags`, { tags: ['ops'] })
    await call(as('sub-writer'), 'PUT', `/api/documents/${below}/icon`, {
      icon: { kind: 'symbol', name: 'rocket', hue: 'blue' },
    })
    await call(as('sub-writer'), 'PUT', `/api/documents/${open}/status`, { status: 'archived' })
    const { files } = await exported('sub-writer', collection)
    const empty = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Empty', kind: 'shared' }),
    )
    const response = await imported(
      'sub-admin',
      empty,
      (await exported('sub-writer', collection)).response.rawPayload,
    )
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ imported: 3, skipped: [] })
    const again = await exported('sub-admin', empty)
    // The same files, but for the identifiers: those were already taken.
    expect(withoutIds(again.files)).toEqual(withoutIds(files))
    expect(again.files.get('Open.md')).toContain('status: archived')
    expect(again.files.get('Open/Below.md')).toContain('- ops')
    expect(again.files.get('Open/Below.md')).toContain('name: rocket')
  })

  test('AC-G-27-1 the archive carries the files and images its documents hold, and another instance imported into shows and offers them; files no document holds stay out', async () => {
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(32, 7),
    ])
    const { as, server, db, team: collection, open, exported } = await setUp()
    const upload = async (name: string, bytes: Buffer) =>
      idOf(
        await server.inject({
          method: 'PUT',
          url: `/api/documents/${open}/attachments?name=${encodeURIComponent(name)}`,
          cookies: { homelab_session: as('sub-writer') },
          headers: { 'content-type': 'application/octet-stream' },
          payload: bytes,
        }),
      )
    const image = await upload('diagram: v2.png', png)
    const file = await upload('notes.txt', Buffer.from('plain words'))
    const unused = await upload('unused.txt', Buffer.from('held by nothing'))
    await db
      .updateTable('documents')
      .set({
        body: `![The diagram](attachment:${image})

[notes.txt](attachment:${file})
`,
      })
      .where('id', '=', open)
      .execute()
    const { response, files } = await exported('sub-writer', collection)
    const held = [...files.keys()].filter((name) => name.startsWith('_attachments/')).toSorted()
    expect(held).toEqual(
      [`_attachments/${file}/notes.txt`, `_attachments/${image}/diagram_ v2.png`].toSorted(),
    )
    expect(held.some((name) => name.includes(unused))).toBe(false)

    // Another instance, with none of these files.
    const other = await setUp()
    const into = idOf(
      await other.call(other.as('sub-admin'), 'POST', '/api/collections', {
        name: 'Moved',
        kind: 'shared',
      }),
    )
    const result = await other.imported('sub-admin', into, response.rawPayload)
    expect(result.statusCode).toBe(200)
    expect(field(result.json(), 'skipped')).toEqual([])
    const shown = await other.server.inject({
      url: `/api/attachments/${image}`,
      cookies: { homelab_session: other.as('sub-admin') },
    })
    expect(shown.statusCode).toBe(200)
    expect(shown.rawPayload.equals(png)).toBe(true)
    expect(shown.headers['content-type']).toBe('image/png')
    const offered = await other.server.inject({
      url: `/api/attachments/${file}`,
      cookies: { homelab_session: other.as('sub-admin') },
    })
    expect(offered.statusCode).toBe(200)
    expect(offered.headers['content-disposition']).toContain('notes.txt')
    // Imported again, the files already there are kept, not doubled.
    expect((await other.imported('sub-admin', into, response.rawPayload)).statusCode).toBe(200)
    expect(
      (await other.db.selectFrom('attachments').select('id').execute())
        .map((each) => each.id)
        .toSorted(),
    ).toEqual([file, image].toSorted())
  })

  test('an archive whose attachment is not a file under its identifier, or too large, is refused whole', async () => {
    const { as, call, imported } = await setUp({ HOMELAB_ATTACHMENT_LIMIT: '10' })
    const into = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name: 'In', kind: 'shared' }),
    )
    const id = '00000000-0000-4000-8000-000000000001'
    for (const name of [
      `_attachments/not-an-id/a.png`,
      `_attachments/${id}`,
      `_attachments/${id}/a/b.png`,
    ]) {
      const answer = await imported(
        'sub-admin',
        into,
        await zipOf({ 'A.md': page('A'), [name]: 'x' }),
      )
      expect(answer.statusCode).toBe(400)
    }
    const large = await imported(
      'sub-admin',
      into,
      await zipOf({ 'A.md': page('A', ''), [`_attachments/${id}/a.txt`]: 'more than ten bytes' }),
    )
    expect(large.statusCode).toBe(400)
    expect(
      await call(as('sub-admin'), 'GET', `/api/collections/${into}/documents`).then((r) =>
        field(r.json(), 'documents'),
      ),
    ).toEqual([])
  })

  test('AC-B-13-2 links between documents are relative links between the archive’s files, and open the documents imported', async () => {
    const { as, call, db, team: collection, open, exported, imported, child } = await setUp()
    const below = await child('sub-writer', open, 'Below')
    await db
      .updateTable('documents')
      .set({
        content: null,
        body: `See [below](https://kb.example.test/documents/${below}#steps) and [the top](/documents/${open}).`,
      })
      .where('id', '=', open)
      .execute()
    await db
      .updateTable('documents')
      .set({ content: null, body: `Back to [the top](/documents/${open}).` })
      .where('id', '=', below)
      .execute()
    const { files, response } = await exported('sub-writer', collection)
    expect(files.get('Open.md')).toContain(
      'See [below](Open/Below.md#steps) and [the top](Open.md).',
    )
    expect(files.get('Open/Below.md')).toContain('Back to [the top](../Open.md).')
    const empty = idOf(
      await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Empty', kind: 'shared' }),
    )
    expect((await imported('sub-admin', empty, response.rawPayload)).statusCode).toBe(200)
    const rows = await db
      .selectFrom('documents')
      .select(['id', 'title', 'body'])
      .where('collection_id', '=', empty)
      .execute()
    const top = rows.find((row) => row.title === 'Open')
    const under = rows.find((row) => row.title === 'Below')
    expect(top?.body).toBe(
      `See [below](/documents/${under?.id ?? ''}#steps) and [the top](/documents/${top?.id ?? ''}).`,
    )
    expect(under?.body).toBe(`Back to [the top](/documents/${top?.id ?? ''}).`)
  })

  test('AC-B-14-2 a file whose name is taken, and one under a document the member may not edit, are skipped and reported; the rest is imported', async () => {
    const { as, call, grant, team: collection, imported, titles } = await setUp()
    const locked = idOf(
      await call(as('sub-admin'), 'POST', `/api/collections/${collection}/documents`, {
        title: 'Locked',
      }),
    )
    await grant(locked, 'edit', 'group', 'nobody')
    const zip = await zipOf({
      'Open.md': page('Open'),
      'Locked/Inside.md': page('Inside'),
      'Fresh.md': page('Fresh'),
      'Fresh/Under.md': page('Under'),
    })
    const response = await imported('sub-writer', collection, zip)
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      imported: 2,
      skipped: [
        { path: 'Locked/Inside.md', reason: 'not_editable' },
        { path: 'Open.md', reason: 'name_taken' },
      ],
    })
    expect(await titles('sub-writer', collection)).toEqual(['Open', 'Secret', 'Locked', 'Fresh'])
  })

  test('a file whose front matter cannot be read is skipped and reported', async () => {
    const { team: collection, imported } = await setUp()
    const zip = await zipOf({ 'Bad.md': '---\ntitle: [unclosed\n---\n', 'Good.md': page('Good') })
    expect((await imported('sub-writer', collection, zip)).json()).toEqual({
      imported: 1,
      skipped: [{ path: 'Bad.md', reason: 'front_matter' }],
    })
  })

  test('AC-B-14-3 an archive larger than the import size is refused, naming the limit', async () => {
    const { team: collection, imported, titles } = await setUp({ HOMELAB_IMPORT_LIMIT: '1000' })
    const zip = await zipOf({ 'Big.md': page('Big', `note: ${'x'.repeat(2000)}\n`) })
    const response = await imported(
      'sub-writer',
      collection,
      Buffer.concat([zip, Buffer.alloc(1000)]),
    )
    expect(response.statusCode).toBe(413)
    expect(response.json()).toMatchObject({
      code: 'import_too_large',
      violations: [{ path: 'archive', code: 'too_large', limit: 1000 }],
    })
    expect(await titles('sub-writer', collection)).toEqual(['Open', 'Secret'])
  })

  test('AC-B-14-3 an archive with a ".." name, a symbolic link or overlapping entries is refused whole, nothing written', async () => {
    const { team: collection, imported, titles } = await setUp()
    // yazl refuses such names, so one of the same length is changed in the bytes.
    const dotted = await zipOf({ 'Fine.md': page('Fine'), 'aa/Up.md': page('Up') })
    const escaping = Buffer.from(
      dotted.toString('latin1').replaceAll('aa/Up.md', '../Up.md'),
      'latin1',
    )
    const linked = new yazl.ZipFile()
    linked.addBuffer(Buffer.from(page('Fine')), 'Fine.md')
    linked.addBuffer(Buffer.from('/etc/passwd'), 'Link.md', { mode: 0o120777 })
    linked.end()
    const symbolic = await buffer(linked.outputStream)
    // The second entry of the central directory pointed at the first's data.
    const overlapping = await zipOf({ 'Fine.md': page('Fine'), 'Other.md': page('Other') })
    const second = overlapping.indexOf(
      Buffer.from([0x50, 0x4b, 0x01, 0x02]),
      overlapping.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) + 4,
    )
    overlapping.writeUInt32LE(0, second + 42)
    const reasons = []
    for (const zip of [escaping, symbolic, overlapping]) {
      const response = await imported('sub-writer', collection, zip)
      expect(response.statusCode).toBe(400)
      reasons.push(field(field(response.json(), 'violations'), '0'))
    }
    expect(reasons).toEqual([
      { path: 'archive', code: 'unsafe_name' },
      { path: 'Link.md', code: 'symbolic_link' },
      { path: 'archive', code: 'overlapping_entries' },
    ])
    expect(await titles('sub-writer', collection)).toEqual(['Open', 'Secret'])
  })

  test('imports past the rate an address may send in a minute are refused (NFR-012)', async () => {
    const { team: collection, imported } = await setUp({ HOMELAB_IMPORT_RATE: '2' })
    const zip = await zipOf({ 'Fresh.md': page('Fresh') })
    const statuses = []
    for (let n = 0; n < 3; n++)
      statuses.push((await imported('sub-writer', collection, zip)).statusCode)
    expect(statuses).toEqual([200, 200, 429])
  })

  test('an import is audited', async () => {
    const { db, team: collection, imported } = await setUp()
    await imported('sub-writer', collection, await zipOf({ 'Fresh.md': page('Fresh') }))
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', '=', 'collection.import')
      .execute()
    expect(actions).toEqual([{ action: 'collection.import', target_kind: 'collection' }])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { team: collection, exported, imported, server } = await setUp()
    const zip = await zipOf({ 'Fresh.md': page('Fresh') })
    const expected: Record<string, readonly [number, number]> = {
      'sub-outsider': [404, 404],
      'sub-reader': [200, 403],
      'sub-writer': [200, 200],
      'sub-coll-admin': [200, 200],
      'sub-admin': [200, 200],
    }
    for (const [account, [onExport, onImport]] of Object.entries(expected)) {
      expect([
        (await exported(account, collection)).response.statusCode,
        (await imported(account, collection, zip)).statusCode,
      ]).toEqual([onExport, onImport])
    }
    expect(
      (await server.inject({ method: 'GET', url: `/api/collections/${collection}/export` }))
        .statusCode,
    ).toBe(401)
  })
})
