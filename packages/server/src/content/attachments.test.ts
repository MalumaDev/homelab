import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { recordVersion } from '../realtime/versions.ts'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'
import { sweepAttachments } from './attachments.ts'

// Files of each kind, by their first bytes (decision-22).
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
])
const polyglot = Buffer.from('GIF89a=1;alert(1)//')
const svg = Buffer.from(
  '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script><rect width="10" height="10"/></svg>',
)
const html = Buffer.from('<!doctype html><script>alert(1)</script>')
const pdf = Buffer.from('%PDF-1.7\n%âãÏÓ\n1 0 obj\n')

const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  const context = await team(settings)
  const { as, server } = context
  const upload = async (account: string, document: string, name: string, bytes: Buffer) =>
    server.inject({
      method: 'PUT',
      url: `/api/documents/${document}/attachments?name=${encodeURIComponent(name)}`,
      cookies: { homelab_session: as(account) },
      headers: { 'content-type': 'application/octet-stream' },
      payload: bytes,
    })
  const fetchAs = async (account: string, url: string) =>
    server.inject({
      method: 'GET',
      url,
      ...(account === '' ? {} : { cookies: { homelab_session: as(account) } }),
    })
  const uploaded = async (account: string, document: string, name: string, bytes: Buffer) =>
    String(field((await upload(account, document, name, bytes)).json(), 'id'))
  return { ...context, upload, fetchAs, uploaded }
}

// Attachments (FR-C-10, FR-C-11, NFR-012, NFR-013; decision-22).
describe('attachments', () => {
  test('AC-C-11-1 an attachment is served to who may read its document, and to nobody else', async () => {
    const { open, secret, uploaded, fetchAs } = await setUp()
    const image = await uploaded('sub-writer', open, 'chart.png', png)
    expect((await fetchAs('sub-reader', `/api/attachments/${image}`)).statusCode).toBe(200)
    expect((await fetchAs('sub-outsider', `/api/attachments/${image}`)).statusCode).toBe(404)
    expect((await fetchAs('', `/api/attachments/${image}`)).statusCode).toBe(401)
    const hidden = await uploaded('sub-writer', secret, 'plan.png', png)
    expect((await fetchAs('sub-reader', `/api/attachments/${hidden}`)).statusCode).toBe(404)
    expect((await fetchAs('sub-writer', `/api/attachments/${hidden}`)).statusCode).toBe(200)
  })

  test('AC-C-10-1 an image is shown, a PDF offered for download, a file past the limit refused naming it', async () => {
    const { open, upload, uploaded, fetchAs } = await setUp({ HOMELAB_ATTACHMENT_LIMIT: '1000' })
    const answer = await upload('sub-writer', open, 'chart.png', png)
    expect(answer.statusCode).toBe(200)
    expect(answer.json()).toMatchObject({ name: 'chart.png', kind: 'image', size: png.length })
    const image = await fetchAs(
      'sub-reader',
      `/api/attachments/${String(field(answer.json(), 'id'))}`,
    )
    expect(image.headers['content-type']).toBe('image/png')
    expect(image.headers['content-disposition']).toMatch(/^inline/)
    const paper = await fetchAs(
      'sub-reader',
      `/api/attachments/${await uploaded('sub-writer', open, 'Relazione è.pdf', pdf)}`,
    )
    expect(paper.headers['content-type']).toBe('application/octet-stream')
    expect(paper.headers['content-disposition']).toBe(
      `attachment; filename="Relazione _.pdf"; filename*=UTF-8''Relazione%20%C3%A8.pdf`,
    )
    const big = await upload('sub-writer', open, 'big.pdf', Buffer.alloc(2000))
    expect(big.statusCode).toBe(413)
    expect(big.json()).toMatchObject({
      code: 'attachment_too_large',
      violations: [{ path: 'attachment', code: 'too_large', limit: 1000 }],
    })
  })

  test('AC-C-10-3 an attached HTML file is a download in a sandbox, whatever it claims, and never shown', async () => {
    const { open, uploaded, fetchAs } = await setUp()
    const page = await fetchAs(
      'sub-reader',
      `/api/attachments/${await uploaded('sub-writer', open, 'page.html', html)}`,
    )
    expect(page.headers['content-type']).toBe('application/octet-stream')
    expect(page.headers['content-disposition']).toMatch(/^attachment;/)
    expect(page.headers['content-security-policy']).toBe("default-src 'none'; sandbox")
    expect(page.headers['x-content-type-options']).toBe('nosniff')
    expect(page.headers['cache-control']).toBe('private, no-store')
  })

  test('an SVG is an image, served as GitHub and GitLab serve it; a polyglot GIF stays an image', async () => {
    const { open, upload, uploaded, fetchAs } = await setUp()
    const answer = await upload('sub-writer', open, 'diagram.svg', svg)
    expect(answer.json()).toMatchObject({ kind: 'image' })
    const drawn = await fetchAs(
      'sub-reader',
      `/api/attachments/${String(field(answer.json(), 'id'))}`,
    )
    expect(drawn.headers['content-type']).toBe('image/svg+xml')
    expect(drawn.headers['content-security-policy']).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    )
    expect(drawn.headers['content-disposition']).toMatch(/^attachment;/)
    expect(drawn.headers['x-content-type-options']).toBe('nosniff')
    expect(drawn.headers['cross-origin-resource-policy']).toBe('same-origin')
    const gif = await fetchAs(
      'sub-reader',
      `/api/attachments/${await uploaded('sub-writer', open, 'x.gif', polyglot)}`,
    )
    expect(gif.headers['content-type']).toBe('image/gif')
    expect(gif.headers['content-security-policy']).toBe("default-src 'none'; sandbox")
  })

  test('AC-C-10-2 a raster image set as the cover shows as the document’s cover; an SVG or a file cannot be one', async () => {
    const { as, call, open, uploaded } = await setUp()
    const image = await uploaded('sub-writer', open, 'cover.png', png)
    const drawing = await uploaded('sub-writer', open, 'd.svg', svg)
    expect(
      (
        await call(as('sub-writer'), 'PUT', `/api/documents/${open}/cover`, {
          attachmentId: drawing,
        })
      ).statusCode,
    ).toBe(400)
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/documents/${open}/cover`, { attachmentId: image }))
        .statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/documents/${open}/cover`, { attachmentId: image }))
        .statusCode,
    ).toBe(204)
    expect(
      field((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).json(), 'cover'),
    ).toBe(image)
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/documents/${open}/cover`, { attachmentId: null }))
        .statusCode,
    ).toBe(204)
    expect(
      field((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).json(), 'cover'),
    ).toBeNull()
  })

  test('a share link’s viewer sees its document’s images, and nothing else', async () => {
    const { as, call, open, secret, uploaded, fetchAs } = await setUp()
    const image = await uploaded('sub-writer', open, 'chart.png', png)
    const other = await uploaded('sub-writer', secret, 'plan.png', png)
    const token = String(
      field((await call(as('sub-writer'), 'POST', `/api/documents/${open}/share`)).json(), 'token'),
    )
    expect((await fetchAs('', `/api/public/shares/${token}/attachments/${image}`)).statusCode).toBe(
      200,
    )
    expect((await fetchAs('', `/api/public/shares/${token}/attachments/${other}`)).statusCode).toBe(
      404,
    )
    expect(
      (await fetchAs('', `/api/public/shares/not-a-token/attachments/${image}`)).statusCode,
    ).toBe(404)
  })

  test('uploading is audited, and refused to who may not edit', async () => {
    const { db, open, upload } = await setUp()
    expect((await upload('sub-reader', open, 'x.png', png)).statusCode).toBe(403)
    expect((await upload('sub-outsider', open, 'x.png', png)).statusCode).toBe(404)
    await upload('sub-writer', open, 'x.png', png)
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', '=', 'attachment.create')
      .execute()
    expect(actions).toEqual([{ action: 'attachment.create', target_kind: 'attachment' }])
  })

  test('uploads past the rate an address may send in a minute are refused (NFR-012)', async () => {
    const { open, upload } = await setUp({ HOMELAB_UPLOAD_RATE: '2' })
    const statuses = []
    for (let n = 0; n < 3; n++)
      statuses.push((await upload('sub-writer', open, 'x.png', png)).statusCode)
    expect(statuses).toEqual([200, 200, 429])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { open, upload, uploaded, fetchAs } = await setUp()
    const image = await uploaded('sub-writer', open, 'x.png', png)
    const expected: Record<string, readonly [number, number]> = {
      '': [401, 401],
      'sub-outsider': [404, 404],
      'sub-reader': [403, 200],
      'sub-writer': [200, 200],
      'sub-coll-admin': [200, 200],
      'sub-admin': [200, 200],
    }
    for (const [account, [onUpload, onRead]] of Object.entries(expected)) {
      expect([
        (await upload(account, open, 'y.png', png)).statusCode,
        (await fetchAs(account, `/api/attachments/${image}`)).statusCode,
      ]).toEqual([onUpload, onRead])
    }
  })

  const dirs: string[] = []
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  test('an image only a version refers to is kept; an upload nothing refers to is swept a day later', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'homelab-attachments-'))
    dirs.push(dir)
    const { db, open, uploaded, fetchAs, memberId } = await setUp({ HOMELAB_DATA_DIR: dir })
    const kept = await uploaded('sub-writer', open, 'kept.png', png)
    const lost = await uploaded('sub-writer', open, 'lost.png', png)
    const content = {
      type: 'doc',
      content: [{ type: 'image', attrs: { attachmentId: kept, alt: '' } }],
    }
    await recordVersion(db, open, content, [await memberId('sub-writer')], new Date().toISOString())
    const files = join(dir, 'attachments')
    expect(await sweepAttachments(db, files, Date.now())).toBe(0)
    const tomorrow = Date.now() + 25 * 60 * 60_000
    expect(await sweepAttachments(db, files, tomorrow)).toBe(1)
    expect((await fetchAs('sub-reader', `/api/attachments/${kept}`)).statusCode).toBe(200)
    expect((await fetchAs('sub-reader', `/api/attachments/${lost}`)).statusCode).toBe(404)
  })
})
