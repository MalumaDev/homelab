import { describe, expect, test } from 'vitest'
import { field, start } from '../test/app.ts'
import { team } from '../test/team.ts'

const noProvider = {
  HOMELAB_LOCAL_ACCOUNTS: 'true',
  HOMELAB_OIDC_ISSUER: '',
  HOMELAB_OIDC_CLIENT_ID: '',
  HOMELAB_OIDC_CLIENT_SECRET: '',
}

// The one-time code the server wrote to its log at start, if any.
const codeIn = (logs: readonly string[]): string | undefined =>
  logs
    .map((line) => /first administrator.*code ([\w-]{16,})/.exec(line)?.[1])
    .find((code) => code !== undefined)

const first = {
  username: 'root',
  name: 'Root Example',
  password: 'the first long password',
}

// The first administrator, made at the first start with the code from the log (FR-A-23).
describe('the first administrator', () => {
  test('AC-A-23-1 made only with the code from the log, in the administrator group; afterwards the page and the code are refused', async () => {
    const { server, logs } = await start(undefined, noProvider)
    expect(field((await server.inject('/auth/setup')).json(), 'needed')).toBe(true)
    const code = codeIn(logs)
    expect(code).toBeDefined()
    const setUp = async (body: object) =>
      server.inject({ method: 'POST', url: '/auth/setup', body })
    expect((await setUp(first)).statusCode).toBe(400)
    expect((await setUp({ ...first, code: 'not-the-code-from-the-log' })).statusCode).toBe(403)
    const made = await setUp({ ...first, code })
    expect(made.statusCode).toBe(204)
    const session = made.cookies.find((cookie) => cookie.name === 'homelab_session')?.value ?? ''
    const me = await server.inject({ url: '/api/me', cookies: { homelab_session: session } })
    expect(me.json()).toMatchObject({ name: 'Root Example', isAdmin: true })
    expect(field((await server.inject('/auth/setup')).json(), 'needed')).toBe(false)
    expect((await setUp({ ...first, username: 'again', code })).statusCode).toBe(404)
    // The code is in the log, as it must be; the password is not.
    expect(logs.join('\n')).not.toContain(first.password)
  })

  test('AC-A-23-1 no first-start page once an administrator has signed in through the provider', async () => {
    const { server, logs } = await team({ HOMELAB_LOCAL_ACCOUNTS: 'true' })
    expect(field((await server.inject('/auth/setup')).json(), 'needed')).toBe(false)
    const code = codeIn(logs) ?? 'none-written-to-the-log'
    expect(
      (await server.inject({ method: 'POST', url: '/auth/setup', body: { ...first, code } }))
        .statusCode,
    ).toBe(404)
  })
})
