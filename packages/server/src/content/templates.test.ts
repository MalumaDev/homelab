import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(16),
])

const setUp = async () => {
  const context = await team()
  const { as, call, team: collection } = context
  const template = async (account: string, title = 'Weekly report') =>
    call(as(account), 'POST', `/api/collections/${collection}/templates`, { title })
  const titles = async (account: string, url: string, key: string) => {
    const list = field((await call(as(account), 'GET', url)).json(), key)
    return (Array.isArray(list) ? list : []).map((each: unknown) => field(each, 'title'))
  }
  return { ...context, template, titles }
}

// A collection's templates (FR-B-11, FR-B-12): each a document of its own, kept apart from the tree.
describe('templates', () => {
  test('AC-B-12-1 templates are made, changed and deleted by editors and administrators only', async () => {
    const { as, call, template } = await setUp()
    const expected: Record<string, number> = {
      '': 401,
      'sub-outsider': 404,
      'sub-reader': 403,
      'sub-writer': 201,
      'sub-coll-admin': 201,
      'sub-admin': 201,
    }
    for (const [account, status] of Object.entries(expected)) {
      expect([account, (await template(account)).statusCode]).toEqual([account, status])
    }
    const made = idOf(await template('sub-writer', 'Minutes'))
    expect(
      (await call(as('sub-reader'), 'PUT', `/api/documents/${made}/title`, { title: 'x' }))
        .statusCode,
    ).toBe(403)
    expect((await call(as('sub-reader'), 'DELETE', `/api/templates/${made}`)).statusCode).toBe(403)
    expect((await call(as('sub-writer'), 'DELETE', `/api/templates/${made}`)).statusCode).toBe(204)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${made}`)).statusCode).toBe(404)
  })

  test('AC-B-11-3 templates are listed apart, never in the tree, the archive or trash, or the export', async () => {
    const { as, call, db, template, titles, team: collection } = await setUp()
    const made = idOf(await template('sub-writer'))
    expect(
      await titles('sub-reader', `/api/collections/${collection}/templates`, 'templates'),
    ).toEqual(['Weekly report'])
    expect(
      await titles('sub-reader', `/api/collections/${collection}/documents`, 'documents'),
    ).not.toContain('Weekly report')
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/documents/${made}/status`, { status: 'trashed' }))
        .statusCode,
    ).toBe(409)
    // Even marked so behind the API's back, it is in no status list.
    await db.updateTable('documents').set({ status: 'archived' }).where('id', '=', made).execute()
    expect(await titles('sub-writer', '/api/documents?status=archived', 'documents')).not.toContain(
      'Weekly report',
    )
    await db.updateTable('documents').set({ status: 'active' }).where('id', '=', made).execute()
    const archive = await call(as('sub-writer'), 'GET', `/api/collections/${collection}/export`)
    expect(archive.rawPayload.includes('Weekly report')).toBe(false)
  })

  test('AC-B-11-1 AC-B-11-2 a document made from a template copies it as it is, and stays so when it changes', async () => {
    const { as, call, db, server, template, team: collection } = await setUp()
    const made = idOf(await template('sub-writer'))
    const image = String(
      field(
        (
          await server.inject({
            method: 'PUT',
            url: `/api/documents/${made}/attachments?name=chart.png`,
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
              text: 'Done this week',
              marks: [{ type: 'textStyle', attrs: { color: 'var(--hue-green-ink)' } }],
            },
          ],
        },
        { type: 'image', attrs: { attachmentId: image, alt: 'Chart', title: null } },
      ],
    }
    await db
      .updateTable('documents')
      .set({ content: JSON.stringify(content), body: 'Done this week' })
      .where('id', '=', made)
      .execute()
    expect(
      (await call(as('sub-writer'), 'PUT', `/api/documents/${made}/tags`, { tags: ['report'] }))
        .statusCode,
    ).toBe(204)
    expect(
      (
        await call(as('sub-writer'), 'PUT', `/api/documents/${made}/icon`, {
          icon: { kind: 'symbol', name: 'file-text', hue: null },
        })
      ).statusCode,
    ).toBe(204)

    const created = await call(
      as('sub-writer'),
      'POST',
      `/api/collections/${collection}/documents`,
      {
        templateId: made,
      },
    )
    expect(created.statusCode).toBe(201)
    const id = idOf(created)
    const shown: unknown = (await call(as('sub-reader'), 'GET', `/api/documents/${id}`)).json()
    expect(shown).toMatchObject({
      title: 'Weekly report',
      tags: [{ name: 'report' }],
      icon: { kind: 'symbol', name: 'file-text', hue: null },
      template: false,
    })
    // Its markdown made from the copied content: the text, then the image.
    expect(String(field(shown, 'body'))).toMatch(/^Done this week\n\n!\[Chart\]\(attachment:/)
    const stored = await db
      .selectFrom('documents')
      .select('content')
      .where('id', '=', id)
      .executeTakeFirstOrThrow()
    expect(JSON.parse(String(stored.content))).toEqual(content)
    // Its state for the editor made from the same content, and its image readable through it.
    expect(
      await db
        .selectFrom('yjs_state')
        .select('document_id')
        .where('document_id', '=', id)
        .executeTakeFirst(),
    ).toBeDefined()
    expect(
      await db
        .selectFrom('attachment_refs')
        .select('attachment_id')
        .where('document_id', '=', id)
        .execute(),
    ).toEqual([{ attachment_id: image }])

    // The template changed afterwards: the document stays as it was (AC-B-11-1).
    await db
      .updateTable('documents')
      .set({ content: JSON.stringify({ type: 'doc', content: [] }), body: '', title: 'Changed' })
      .where('id', '=', made)
      .execute()
    await call(as('sub-writer'), 'PUT', `/api/documents/${made}/tags`, { tags: [] })
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${id}`)).json()).toMatchObject({
      title: 'Weekly report',
      tags: [{ name: 'report' }],
    })
    // A title of one's own wins over the template's; with neither, it is refused (AC-B-04-2).
    expect(
      field(
        (
          await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
            title: 'Week 42',
            templateId: made,
          })
        ).json(),
        'title',
      ),
    ).toBe('Week 42')
    expect(
      (
        await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
          title: ' ',
        })
      ).statusCode,
    ).toBe(400)
  })

  test('a template of another collection, or one the member may not read, cannot be used', async () => {
    const { as, call, template, team: collection } = await setUp()
    const made = idOf(await template('sub-writer'))
    const elsewhere = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Mine', kind: 'personal' }),
    )
    expect(
      (
        await call(as('sub-writer'), 'POST', `/api/collections/${elsewhere}/documents`, {
          templateId: made,
        })
      ).statusCode,
    ).toBe(400)
    expect(
      (
        await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
          templateId: 'no-such-template',
        })
      ).statusCode,
    ).toBe(400)
  })
})
