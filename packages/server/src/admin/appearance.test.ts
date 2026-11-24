import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('synthetic logo'),
])
const svg = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>',
)

const setUp = async () => {
  const context = await team()
  const { as, call, server } = context
  const session = (account: string) =>
    account === '' ? {} : { cookies: { homelab_session: as(account) } }
  const read = async (account = ''): Promise<unknown> =>
    (await server.inject({ method: 'GET', url: '/api/appearance', ...session(account) })).json()
  const upload = async (account: string, bytes: Buffer) =>
    server.inject({
      method: 'PUT',
      url: '/api/appearance/logo',
      ...session(account),
      headers: { 'content-type': 'application/octet-stream' },
      payload: bytes,
    })
  const setAccent = async (account: string, accent: object) =>
    call(as(account), 'PUT', '/api/appearance/accent', accent)
  const setName = async (account: string, name: string) =>
    call(as(account), 'PUT', '/api/appearance/name', { name })
  return { ...context, session, read, upload, setAccent, setName }
}

// The system's appearance (FR-G-16, FR-G-19): set by an administrator, read by anyone, a public page's viewer too.
describe('the appearance', () => {
  test('AC-G-19-1 a name and a logo set by an administrator are what any member, and anyone without a session, sees', async () => {
    const { read, upload, setName, server, session } = await setUp()
    expect(await read()).toEqual({
      name: 'homelab',
      accent: { light: null, dark: null },
      logo: null,
    })
    expect((await setName('sub-admin', 'Example Co')).statusCode).toBe(204)
    expect((await upload('sub-admin', png)).statusCode).toBe(204)
    for (const account of ['', 'sub-reader', 'sub-outsider']) {
      const seen = await read(account)
      expect(field(seen, 'name')).toBe('Example Co')
      const logo = field(seen, 'logo')
      expect(logo).toMatch(/^\/api\/appearance\/logo\?v=/)
      const image = await server.inject({ method: 'GET', url: String(logo), ...session(account) })
      expect(image.statusCode).toBe(200)
      expect(image.headers['content-type']).toBe('image/png')
      expect(image.headers['x-content-type-options']).toBe('nosniff')
      expect(image.rawPayload.equals(png)).toBe(true)
    }
  })

  test('AC-G-19-2 an SVG, a PNG over 1 MB, a file named .png that is not an image and a name of 41 characters are refused, saying why, and the name and logo in use stay', async () => {
    const { read, upload, setName } = await setUp()
    await setName('sub-admin', 'Example Co')
    await upload('sub-admin', png)
    const before = await read()
    const answers = [
      await upload('sub-admin', svg),
      await upload('sub-admin', Buffer.from('not an image')),
      await upload('sub-admin', Buffer.concat([png, Buffer.alloc(1024 * 1024)])),
    ]
    expect(answers.map((answer) => [answer.statusCode, field(answer.json(), 'code')])).toEqual([
      [415, 'logo_type'],
      [415, 'logo_type'],
      [413, 'logo_too_large'],
    ])
    expect(field(answers[2]?.json(), 'violations')).toEqual([
      { path: 'logo', code: 'too_large', limit: 1024 * 1024 },
    ])
    const long = await setName('sub-admin', 'x'.repeat(41))
    expect(long.statusCode).toBe(400)
    expect(field(long.json(), 'violations')).toEqual([
      { path: 'body/name', code: 'too_big', limit: 40 },
    ])
    expect(await read()).toEqual(before)
  })

  test('AC-G-16-2 an accent below its contrast on a surface is refused with the measured ratio and the surface, and the colour in use stays', async () => {
    const { read, setAccent } = await setUp()
    expect((await setAccent('sub-admin', { light: '#1f4fc0', dark: '#8fb0ff' })).statusCode).toBe(
      204,
    )
    const yellow = await setAccent('sub-admin', { light: '#ffd400', dark: '#8fb0ff' })
    expect(yellow.statusCode).toBe(400)
    expect(field(yellow.json(), 'code')).toBe('accent_contrast')
    expect(field(yellow.json(), 'violations')).toEqual([
      { path: 'light.page', code: 'contrast', limit: 4.5, measured: 1.36 },
      { path: 'light.panels', code: 'contrast', limit: 4.5, measured: 1.43 },
      { path: 'light.sidebar', code: 'contrast', limit: 3, measured: 1.24 },
    ])
    expect(field(await read('sub-reader'), 'accent')).toEqual({ light: '#1f4fc0', dark: '#8fb0ff' })
    expect((await setAccent('sub-admin', { light: null, dark: null })).statusCode).toBe(204)
    expect(field(await read(), 'accent')).toEqual({ light: null, dark: null })
  })

  test('only an administrator changes the appearance, anyone reads it, and each change is audited (NFR-015)', async () => {
    const { db, read, upload, setAccent, setName, call, as } = await setUp()
    const roles = ['', 'sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-outsider', 'sub-admin']
    const got = []
    for (const role of roles) {
      const session = role === '' ? '' : as(role)
      got.push([
        (await call(session, 'GET', '/api/appearance')).statusCode,
        (await call(session, 'PUT', '/api/appearance/name', { name: 'Example Co' })).statusCode,
        (await call(session, 'PUT', '/api/appearance/accent', { light: null, dark: null }))
          .statusCode,
        (await (role === '' ? call('', 'PUT', '/api/appearance/logo') : upload(role, png)))
          .statusCode,
        (await call(session, 'DELETE', '/api/appearance/logo')).statusCode,
      ])
    }
    expect(got).toEqual([
      [200, 401, 401, 401, 401],
      [200, 403, 403, 403, 403],
      [200, 403, 403, 403, 403],
      [200, 403, 403, 403, 403],
      [200, 403, 403, 403, 403],
      [200, 204, 204, 204, 204],
    ])
    expect(field(await read(), 'logo')).toBeNull()
    await setName('sub-admin', 'Example Co')
    await setAccent('sub-admin', { light: '#ffd400', dark: null })
    const audited = await db
      .selectFrom('audit')
      .select(['action', 'target_id', 'outcome'])
      .where('action', '=', 'appearance.set')
      .execute()
    expect(audited).toEqual([
      { action: 'appearance.set', target_id: 'name', outcome: 'done' },
      { action: 'appearance.set', target_id: 'accent', outcome: 'done' },
      { action: 'appearance.set', target_id: 'logo', outcome: 'done' },
      { action: 'appearance.set', target_id: 'logo', outcome: 'done' },
      { action: 'appearance.set', target_id: 'name', outcome: 'done' },
    ])
  })
})
