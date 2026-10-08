import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, me, signIn } from '../test/identity-provider.ts'

describe('how the member’s tree shows long titles (FR-F-11)', () => {
  test('a new member’s titles are cut, not wrapped', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const { session } = await signIn(server, idp, 'sub-ada')
    expect((await me(server, session?.value)).json()).toMatchObject({ titles: 'cut' })
  })

  test('AC-F-11-2 wrapped titles are still wrapped at the next sign-in', async () => {
    const idp = await identityProvider()
    idp.accounts.set('sub-ada', { name: 'Ada' })
    const { server } = await start(idp.issuer)
    const first = await signIn(server, idp, 'sub-ada')
    const chosen = await server.inject({
      method: 'PUT',
      url: '/api/me/titles',
      cookies: { homelab_session: first.session?.value ?? '' },
      body: { titles: 'wrap' },
    })
    expect(chosen.statusCode).toBe(204)
    const next = await signIn(server, idp, 'sub-ada')
    expect((await me(server, next.session?.value)).json()).toMatchObject({ titles: 'wrap' })
  })
})
