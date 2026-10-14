import { describe, expect, test } from 'vitest'
import { recordVersion } from '../realtime/versions.ts'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

// A step of the walk done: its answer a success, named in the failure if not.
const ok = (answer: Readonly<{ statusCode: number }>, what: string) => {
  expect([what, answer.statusCode < 300]).toEqual([what, true])
}

// Every action of FR-D-07 that exists by S4, carried out once, and the audit read after (AC-D-07-1). Access
// requests (S5), MCP tokens (S8), git sync and SSH hosts (S9) join when they arrive.
describe('the audit of every action', () => {
  test('AC-D-07-1 each action carried out leaves one entry for it', async () => {
    const { as, call, db, server, team: collection, open, memberId } = await team()
    const admin = as('sub-admin')
    const made = idOf(
      await call(admin, 'POST', `/api/collections/${collection}/documents`, { title: 'Walk' }),
    )
    await recordVersion(
      db,
      made,
      { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'One.' }] }] },
      [await memberId('sub-admin')],
      new Date().toISOString(),
    )
    ok(await call(admin, 'PUT', `/api/documents/${made}/title`, { title: 'Walked' }), 'rename')
    ok(
      await call(admin, 'PUT', `/api/documents/${made}/place`, { parentId: open, index: 0 }),
      'move',
    )
    ok(await call(admin, 'PUT', `/api/documents/${made}/status`, { status: 'archived' }), 'archive')
    ok(await call(admin, 'PUT', `/api/documents/${made}/status`, { status: 'trashed' }), 'trash')
    ok(await call(admin, 'PUT', `/api/documents/${made}/status`, { status: 'active' }), 'restore')
    const versions: unknown = field(
      (await call(admin, 'GET', `/api/documents/${made}/versions`)).json(),
      'versions',
    )
    const first: unknown = Array.isArray(versions) ? versions[0] : undefined
    ok(await call(admin, 'POST', `/api/versions/${String(field(first, 'id'))}/restore`), 'version')
    ok(
      await call(admin, 'PUT', `/api/documents/${made}/permissions`, {
        read: [{ kind: 'group', name: 'staff' }],
        edit: null,
      }),
      'permissions',
    )
    const share = await call(admin, 'POST', `/api/documents/${made}/share`)
    ok(share, 'share')
    ok(await call(admin, 'DELETE', `/api/shares/${String(field(share.json(), 'id'))}`), 'revoke')
    ok(
      await server.inject({
        method: 'PUT',
        url: `/api/documents/${made}/attachments?name=dot.png`,
        cookies: { homelab_session: admin },
        headers: { 'content-type': 'application/octet-stream' },
        payload: png,
      }),
      'attachment',
    )
    const template = await call(admin, 'POST', `/api/collections/${collection}/templates`, {
      title: 'Form',
    })
    ok(template, 'template')
    ok(await call(admin, 'DELETE', `/api/templates/${idOf(template)}`), 'template deleted')
    const other = idOf(
      await call(admin, 'POST', `/api/collections`, { name: 'Other', kind: 'shared' }),
    )
    const archive = await server.inject({
      method: 'GET',
      url: `/api/collections/${collection}/export`,
      cookies: { homelab_session: admin },
    })
    ok(archive, 'export')
    ok(
      await server.inject({
        method: 'POST',
        url: `/api/collections/${other}/import`,
        cookies: { homelab_session: admin },
        headers: { 'content-type': 'application/zip' },
        payload: archive.rawPayload,
      }),
      'import',
    )
    // Deleted for good from the trash only (FR-B-07).
    await call(admin, 'PUT', `/api/documents/${made}/status`, { status: 'trashed' })
    ok(await call(admin, 'DELETE', `/api/documents/${made}`), 'delete')
    ok(
      await server.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies: { homelab_session: admin },
      }),
      'sign-out',
    )

    const actions = new Set(
      (await db.selectFrom('audit').select('action').execute()).map((entry) => entry.action),
    )
    expect(
      [
        'member.sign-in',
        'member.sign-out',
        'document.create',
        'document.version',
        'document.rename',
        'document.move',
        'document.archive',
        'document.trash',
        'document.restore',
        'version.restore',
        'document.delete',
        'document.permissions',
        'share.create',
        'share.revoke',
        'attachment.create',
        'template.create',
        'template.delete',
        'collection.create',
        'collection.export',
        'collection.import',
      ].filter((action) => !actions.has(action)),
    ).toEqual([])
  })
})
