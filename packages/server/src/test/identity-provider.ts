// The OIDC provider of tests: login and consent finish on their own for the account the test chose.
import { createServer } from 'node:http'
import { onCleanup, type start } from './app.ts'
import { startProvider, type Account } from './oidc-provider.ts'

export { clientId, clientSecret, type Account } from './oidc-provider.ts'
export const publicUrl = 'https://kb.example.test'

const freePort = async (): Promise<number> =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const address = probe.address()
      probe.close(() => {
        resolve(typeof address === 'object' && address !== null ? address.port : 0)
      })
    })
  })

export const identityProvider = async () => {
  const accounts = new Map<string, Account>()
  let signingInAs = ''
  const { issuer, requests, close } = await startProvider({
    port: await freePort(),
    publicUrl,
    accounts,
    signInAs: () => signingInAs,
  })
  onCleanup(close)

  return {
    issuer,
    accounts,
    requests,
    // Follows the provider's redirects as a browser would, up to the redirect back to the system.
    authorize: async (authorizationUrl: string, accountId: string): Promise<string> => {
      signingInAs = accountId
      const cookies = new Map<string, string>()
      let next = authorizationUrl
      for (let hop = 0; hop < 10; hop++) {
        if (next.startsWith(publicUrl)) return next
        const response = await fetch(next, {
          redirect: 'manual',
          headers: { cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ') },
        })
        for (const line of response.headers.getSetCookie()) {
          const [pair = ''] = line.split(';')
          const [name = '', value = ''] = pair.split('=')
          cookies.set(name, value)
        }
        const location = response.headers.get('location')
        if (location === null)
          throw new Error(`the provider answered ${response.status} without a redirect`)
        next = new URL(location, next).href
      }
      throw new Error('too many redirects')
    },
  }
}

type Server = Awaited<ReturnType<typeof start>>['server']
type Idp = Awaited<ReturnType<typeof identityProvider>>

// Signs in through the provider as a browser would. `headers` are what a proxy in front adds, such
// as the original scheme; `from` is the page the sign-in starts from.
export const signIn = async (
  server: Server,
  idp: Readonly<Pick<Idp, 'authorize'>>,
  accountId: string,
  headers: Readonly<Record<string, string>> = {},
  from = '/auth/login',
) => {
  const first = await server.inject({ url: from, headers })
  const location = String(first.headers.location)
  // A page leads to /auth/login first; follow it as a browser would.
  const login = location.startsWith('/auth/login')
    ? await server.inject({ url: location, headers })
    : first
  const pending = login.cookies.find((cookie) => cookie.name === 'homelab_sign_in')
  const back = new URL(await idp.authorize(String(login.headers.location), accountId))
  const callback = await server.inject({
    url: `${back.pathname}${back.search}`,
    headers,
    cookies: { homelab_sign_in: pending?.value ?? '' },
  })
  const session = callback.cookies.find((cookie) => cookie.name === 'homelab_session')
  return { callback, session }
}

export const me = async (server: Server, session: string | undefined) =>
  server.inject({ url: '/api/me', cookies: { homelab_session: session ?? '' } })
