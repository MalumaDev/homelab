import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { collab, eventually, type } from '../test/collab.ts'
import { team } from '../test/team.ts'

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(16),
])

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// A client build of its own: the export's styles and one Twemoji drawing.
const clientBuild = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-client-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'emoji'))
  writeFileSync(join(dir, 'export.css'), '.document-body { color: #111 }')
  writeFileSync(join(dir, 'emoji', '1f680.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
  return dir
}

const setUp = async () => {
  const context = await team({ HOMELAB_CLIENT_DIR: clientBuild() })
  const { as, server, db, open } = context
  const image = String(
    field(
      (
        await server.inject({
          method: 'PUT',
          url: `/api/documents/${open}/attachments?name=chart.png`,
          cookies: { homelab_session: as('sub-writer') },
          headers: { 'content-type': 'application/octet-stream' },
          payload: png,
        })
      ).json(),
      'id',
    ),
  )
  const content = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Launch 🚀',
            marks: [{ type: 'textStyle', attrs: { color: 'var(--hue-red-ink)' } }],
          },
        ],
      },
      { type: 'image', attrs: { attachmentId: image, alt: 'Chart' } },
      { type: 'attachment', attrs: { attachmentId: 'a-file', name: 'Notes.pdf', size: 2048 } },
    ],
  }
  await db
    .updateTable('documents')
    .set({ content: JSON.stringify(content), body: 'Launch 🚀' })
    .where('id', '=', open)
    .execute()
  const exported = async (account: string, documentId = open) =>
    server.inject({
      method: 'GET',
      url: `/api/documents/${documentId}/export.html`,
      ...(account === '' ? {} : { cookies: { homelab_session: as(account) } }),
    })
  return { ...context, exported }
}

// A document exported as one HTML file (FR-B-24, decision-24 point 3).
describe('the HTML export', () => {
  test('AC-B-24-1 one file: the document drawn, its styles and images inside, no script, nothing fetched', async () => {
    const { exported } = await setUp()
    const file = await exported('sub-reader')
    expect(file.statusCode).toBe(200)
    expect(file.headers['content-type']).toBe('text/html; charset=utf-8')
    expect(file.headers['content-disposition']).toBe(
      `attachment; filename="Open.html"; filename*=UTF-8''Open.html`,
    )
    const html = file.body
    expect(html).toMatch(/^<!doctype html>/)
    expect(html).toContain(
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">`,
    )
    expect(html).toContain('<title>Open</title>')
    expect(html).toContain('<h1>Open</h1>')
    expect(html).toContain('.document-body { color: #111 }')
    expect(html).toContain('<span style="color: var(--hue-red-ink)">Launch')
    expect(html).toMatch(/<img class="emoji" src="data:image\/svg\+xml;base64,[\w+/=]+" alt="🚀"/)
    expect(html).toMatch(/<img src="data:image\/png;base64,[\w+/=]+" alt="Chart"/)
    // A file is named, not inside: it cannot be reached from a file opened offline.
    expect(html).toContain('Notes.pdf')
    expect(html).not.toMatch(/<a [^>]*download/)
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/(?:src|href)="(?:https?:)?\/\//)
  })

  test('only who may read the document exports it, and the export is audited', async () => {
    const { exported, db } = await setUp()
    expect((await exported('')).statusCode).toBe(401)
    expect((await exported('sub-outsider')).statusCode).toBe(404)
    expect((await exported('sub-reader')).statusCode).toBe(200)
    const audit = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', '=', 'document.export')
      .execute()
    expect(audit).toEqual([{ action: 'document.export', target_kind: 'document' }])
  })

  test('AC-B-24-4 a document open in real time is exported and shared as it is now, before it is next stored', async () => {
    // Stored only a minute after a change: what is exported cannot come from the stored copy.
    const { connect, open, as, call, server } = await collab({
      HOMELAB_COLLAB_DEBOUNCE_MS: '60000',
      HOMELAB_CLIENT_DIR: clientBuild(),
    })
    const token = String(
      field((await call(as('sub-writer'), 'POST', `/api/documents/${open}/share`)).json(), 'token'),
    )
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'Fresh words')
    const exported = async () =>
      (
        await server.inject({
          method: 'GET',
          url: `/api/documents/${open}/export.html`,
          cookies: { homelab_session: as('sub-reader') },
        })
      ).body
    await eventually(async () => (await exported()).includes('Fresh words'))
    expect(JSON.stringify((await call('', 'GET', `/api/public/shares/${token}`)).json())).toContain(
      'Fresh words',
    )
  })
})
