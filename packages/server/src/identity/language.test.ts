import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

describe('the member’s language', () => {
  test('AC-G-13-1 a new member has no language chosen, so the interface starts in English', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    expect((await me(server, session?.value)).json()).toMatchObject({ language: 'en' })
  })

  test('AC-G-13-1 a chosen language is kept at the next sign-in', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const first = await signIn(server, idp, 'sub-ada')
    const chosen = await server.inject({
      method: 'PUT',
      url: '/api/me/language',
      cookies: { homelab_session: first.session?.value ?? '' },
      body: { language: 'it' },
    })
    expect(chosen.statusCode).toBe(204)
    const next = await signIn(server, idp, 'sub-ada')
    expect((await me(server, next.session?.value)).json()).toMatchObject({ language: 'it' })
  })

  test('only a language the interface ships is accepted', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    const refused = await server.inject({
      method: 'PUT',
      url: '/api/me/language',
      cookies: { homelab_session: session?.value ?? '' },
      body: { language: 'fr' },
    })
    expect(refused.statusCode).toBe(400)
  })
})
