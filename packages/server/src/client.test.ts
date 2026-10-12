import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { onCleanup, start } from './test/app.ts'
import { identityProvider, signIn } from './test/identity-provider.ts'
import { rmSync } from 'node:fs'

const clientBuild = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-client-'))
  onCleanup(() => {
    rmSync(dir, { recursive: true, force: true })
  })
  mkdirSync(join(dir, 'assets'))
  writeFileSync(
    join(dir, 'index.html'),
    '<!doctype html><html><head><title>homelab</title></head></html>',
  )
  writeFileSync(join(dir, 'assets', 'app-1a2b.js'), 'console.log(1)')
  return dir
}

const setUp = async () => {
  const idp = await identityProvider()
  idp.accounts.set('sub-ada', { name: 'Ada' })
  const { server } = await start(idp.issuer, { HOMELAB_CLIENT_DIR: clientBuild() })
  const { session } = await signIn(server, idp, 'sub-ada')
  return { server, session: session?.value ?? '' }
}

describe('the client, served by the server', () => {
  test('a page with a session gets the client', async () => {
    const { server, session } = await setUp()
    for (const page of ['/', '/collections/c1', '/documents/d1']) {
      const response = await server.inject({ url: page, cookies: { homelab_session: session } })
      expect(response.statusCode).toBe(200)
      expect(response.headers['content-type']).toMatch(/^text\/html/)
      expect(response.body).toMatch(/<title>homelab<\/title>/)
    }
  })

  test('AC-NFR-013-2 a page tells the client the nonce its policy allows for the styles it adds', async () => {
    const { server, session } = await setUp()
    const page = await server.inject({ url: '/', cookies: { homelab_session: session } })
    const nonce = /<meta property="csp-nonce" nonce="([\w+/=-]{22,})" \/>/.exec(page.body)?.[1]
    expect(String(page.headers['content-security-policy'])).toContain(
      `style-src 'self' 'nonce-${String(nonce)}';`,
    )
    const again = await server.inject({ url: '/', cookies: { homelab_session: session } })
    expect(again.body).not.toContain(String(nonce))
  })

  test('the client’s assets need no session and may be cached for good', async () => {
    const { server } = await setUp()
    const asset = await server.inject('/assets/app-1a2b.js')
    expect(asset.statusCode).toBe(200)
    expect(asset.headers['cache-control']).toMatch(/immutable/)
  })

  test('an unknown API address stays a 404 in the error shape', async () => {
    const { server, session } = await setUp()
    const response = await server.inject({
      url: '/api/nothing',
      cookies: { homelab_session: session },
    })
    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ code: 'not_found' })
  })
})
