// A standards-compliant OIDC provider for tests (decision-12 point 4), with synthetic accounts. Login and
// consent finish on their own for the account the test chose.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { Provider } from 'oidc-provider'
import { onCleanup, type start } from './app.ts'

export interface Account {
  readonly name?: string
  readonly preferred_username?: string
  readonly email?: string
  readonly groups?: readonly string[]
}

export const clientId = 'homelab'
export const clientSecret = 'synthetic-secret'
export const publicUrl = 'https://kb.example.test'

export const identityProvider = async () => {
  const accounts = new Map<string, Account>()
  let requests = 0
  let signingInAs = ''
  const port = await new Promise<number>((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const address = probe.address()
      probe.close(() => {
        resolve(typeof address === 'object' && address !== null ? address.port : 0)
      })
    })
  })
  const issuer = `http://127.0.0.1:${port}`
  const provider = new Provider(issuer, {
    clients: [
      {
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uris: [`${publicUrl}/auth/callback`],
        response_types: ['code'],
        grant_types: ['authorization_code'],
      },
    ],
    findAccount: (_context, id) => {
      const account = accounts.get(id)
      return account === undefined
        ? undefined
        : {
            accountId: id,
            claims: () => ({ sub: id, ...account, groups: [...(account.groups ?? [])] }),
          }
    },
    claims: {
      openid: ['sub'],
      profile: ['name', 'preferred_username'],
      email: ['email'],
      groups: ['groups'],
    },
    conformIdTokenClaims: false,
    features: { devInteractions: { enabled: false } },
    interactions: { url: (_context, interaction) => `/interaction/${interaction.uid}` },
    pkce: { required: () => true },
    cookies: { keys: ['synthetic-cookie-key'] },
  })

  const finish = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const details = await provider.interactionDetails(request, response)
    if (details.prompt.name === 'login') {
      await provider.interactionFinished(request, response, { login: { accountId: signingInAs } })
      return
    }
    const grant = new provider.Grant({ accountId: signingInAs, clientId })
    grant.addOIDCScope('openid profile email groups')
    const grantId = await grant.save()
    await provider.interactionFinished(
      request,
      response,
      { consent: { grantId } },
      { mergeWithLastSubmission: true },
    )
  }

  const callback = provider.callback()
  const server = createServer((request, response) => {
    requests += 1
    if (request.url?.startsWith('/interaction/') === true) void finish(request, response)
    else void callback(request, response)
  })
  await new Promise<void>((resolve) => {
    server.listen(port, '127.0.0.1', resolve)
  })
  onCleanup(() => {
    server.close()
  })

  return {
    issuer,
    accounts,
    requests: () => requests,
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
