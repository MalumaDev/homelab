import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

describe('the member’s layout, compact or comfortable (FR-F-10)', () => {
  test('a new member’s layout is comfortable', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    expect((await me(server, session?.value)).json()).toMatchObject({ density: 'comfortable' })
  })

  test('AC-F-10-1 a compact layout chosen is still compact at the next sign-in', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const first = await signIn(server, idp, 'sub-ada')
    const chosen = await server.inject({
      method: 'PUT',
      url: '/api/me/density',
      cookies: { homelab_session: first.session?.value ?? '' },
      body: { density: 'compact' },
    })
    expect(chosen.statusCode).toBe(204)
    const next = await signIn(server, idp, 'sub-ada')
    expect((await me(server, next.session?.value)).json()).toMatchObject({ density: 'compact' })
  })

  test('only compact or comfortable is accepted', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    const refused = await server.inject({
      method: 'PUT',
      url: '/api/me/density',
      cookies: { homelab_session: session?.value ?? '' },
      body: { density: 'tiny' },
    })
    expect(refused.statusCode).toBe(400)
  })

  test('without a session the layout cannot be set', async () => {
    const idp = await identityProvider()
    const { server } = await start(idp.issuer)
    const refused = await server.inject({
      method: 'PUT',
      url: '/api/me/density',
      body: { density: 'compact' },
    })
    expect(refused.statusCode).toBe(401)
  })
})
