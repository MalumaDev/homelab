import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

describe('the member’s theme', () => {
  test('a new member has no theme chosen, so the interface follows the device', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    expect((await me(server, session?.value)).json()).toMatchObject({ theme: 'device' })
  })

  test('AC-F-12-1 a chosen theme is kept at the next sign-in', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const first = await signIn(server, idp, 'sub-ada')
    const chosen = await server.inject({
      method: 'PUT',
      url: '/api/me/theme',
      cookies: { homelab_session: first.session?.value ?? '' },
      body: { theme: 'dark' },
    })
    expect(chosen.statusCode).toBe(204)
    const next = await signIn(server, idp, 'sub-ada')
    expect((await me(server, next.session?.value)).json()).toMatchObject({ theme: 'dark' })
  })

  test('only light, dark or the device’s setting is accepted', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    const refused = await server.inject({
      method: 'PUT',
      url: '/api/me/theme',
      cookies: { homelab_session: session?.value ?? '' },
      body: { theme: 'sepia' },
    })
    expect(refused.statusCode).toBe(400)
  })
})
