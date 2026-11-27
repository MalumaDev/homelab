import { describe, expect, test } from 'vitest'
import { ConfigError, loadConfig } from './config/config.ts'
import { start } from './test/app.ts'

// The server as the desktop app runs it (S12 step 3, FR-G-24, decision-31): on the computer's loopback address only,
// answering only requests that name it, so that a page elsewhere reaching it by another name (DNS rebinding) is
// refused.
const desktop = {
  HOMELAB_PUBLIC_URL: 'http://127.0.0.1:41780',
  HOMELAB_HOST: '127.0.0.1',
  HOMELAB_PORT: '41780',
  HOMELAB_DESKTOP: 'true',
}

describe('the server in the desktop app', () => {
  test('AC-G-24-1 a request naming another host is refused; one naming the local address answers', async () => {
    const { server } = await start(undefined, desktop)
    const asked = async (host: string) =>
      (await server.inject({ url: '/health/live', headers: { host } })).statusCode
    expect(await asked('127.0.0.1:41780')).toBe(200)
    expect(await asked('evil.example.test:41780')).toBe(403)
    expect(await asked('localhost:41780')).toBe(403)
    expect(await asked('127.0.0.1:41781')).toBe(403)
  })

  test('AC-G-24-1 it refuses to start listening anywhere but the loopback address', () => {
    const settings = {
      HOMELAB_DATA_DIR: '/data',
      HOMELAB_LOCAL_ACCOUNTS: 'true',
      HOMELAB_ADMIN_GROUP: 'administrators',
      ...desktop,
    }
    expect(() => loadConfig({ ...settings, HOMELAB_HOST: '0.0.0.0' }, () => '')).toThrow(
      ConfigError,
    )
    expect(() =>
      loadConfig({ ...settings, HOMELAB_PUBLIC_URL: 'https://kb.example.test' }, () => ''),
    ).toThrow(ConfigError)
    expect(loadConfig(settings, () => '').desktop).toBe(true)
  })

  test('a server not in the desktop app answers whatever host it is asked by', async () => {
    const { server } = await start()
    const response = await server.inject({
      url: '/health/live',
      headers: { host: 'other.example.test' },
    })
    expect(response.statusCode).toBe(200)
  })
})
