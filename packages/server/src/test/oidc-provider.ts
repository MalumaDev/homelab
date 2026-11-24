// A standards-compliant OIDC provider for tests and local development (decision-12 point 4), with
// synthetic accounts only. It never ships: nothing outside tests and `dev/` imports it.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { Provider } from 'oidc-provider'

export interface Account {
  readonly name?: string
  readonly preferred_username?: string
  readonly email?: string
  readonly groups?: readonly string[]
}

// The synthetic accounts of local development and the end-to-end tests. Only the language test signs
// in as Carla, so that her choice changes no other test.
export const developmentAccounts: ReadonlyMap<string, Account> = new Map([
  ['ada', { name: 'Ada Example', email: 'ada@example.test', groups: ['staff'] }],
  ['grace', { name: 'Grace Example', email: 'grace@example.test', groups: ['kb-admins'] }],
  ['carla', { name: 'Carla Example', email: 'carla@example.test', groups: ['staff'] }],
  // A writer and a collection administrator for the permission tests (S2a).
  ['dora', { name: 'Dora Example', email: 'dora@example.test', groups: ['staff', 'editors'] }],
  ['bruno', { name: 'Bruno Example', email: 'bruno@example.test', groups: [] }],
  // An administrator with many collections of her own, for the long-page test alone (task-89), so that no other
  // test's pages grow with them.
  ['ivy', { name: 'Ivy Example', email: 'ivy@example.test', groups: ['kb-admins'] }],
  // A reader in Italian for S9a's exit alone (e2e/s9a-exit.spec.ts), her language changing no other test.
  ['nina', { name: 'Nina Example', email: 'nina@example.test', groups: ['staff'] }],
])

export const clientId = 'homelab'
export const clientSecret = 'synthetic-secret'

interface ProviderOptions {
  readonly port: number
  // Where it listens; its issuer stays 127.0.0.1, which a container sharing its network also reaches.
  readonly host?: string
  readonly publicUrl: string
  readonly accounts: ReadonlyMap<string, Account>
  // The account to sign in as without asking; when it gives none, a page lets a person choose.
  readonly signInAs: () => string | undefined
}

const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

const formField = async (request: IncomingMessage, name: string): Promise<string> => {
  let body = ''
  for await (const chunk of request) body += String(chunk)
  return new URLSearchParams(body).get(name) ?? ''
}

export const startProvider = async ({
  port,
  host = '127.0.0.1',
  publicUrl,
  accounts,
  signInAs,
}: ProviderOptions) => {
  let requests = 0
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

  const chooser = (uid: string): string => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Sign in (development)</title></head>
<body><main><h1>Sign in as a synthetic account</h1>
<form method="post" action="/interaction/${escape(uid)}">
${[...accounts]
  .map(
    ([id, account]) =>
      `<button type="submit" name="account" value="${escape(id)}">${escape(account.name ?? id)}</button>`,
  )
  .join('\n')}
</form></main></body></html>`

  const interact = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const details = await provider.interactionDetails(request, response)
    if (details.prompt.name === 'login') {
      const chosen = request.method === 'POST' ? await formField(request, 'account') : signInAs()
      if (chosen === undefined || !accounts.has(chosen)) {
        response.setHeader('content-type', 'text/html; charset=utf-8')
        response.end(chooser(details.uid))
        return
      }
      await provider.interactionFinished(request, response, { login: { accountId: chosen } })
      return
    }
    const accountId = details.session?.accountId ?? ''
    const grant = new provider.Grant({ accountId, clientId })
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
    // A sign-in the provider refuses (an expired or foreign interaction) answers 400, never stops the server.
    if (request.url?.startsWith('/interaction/') === true)
      void interact(request, response).catch((error: unknown) => {
        console.error('development sign-in refused:', request.method, request.url, String(error))
        if (!response.headersSent) response.writeHead(400)
        response.end()
      })
    else void callback(request, response)
  })
  await new Promise<void>((resolve) => {
    server.listen(port, host, resolve)
  })
  return {
    issuer,
    requests: () => requests,
    close: () => {
      server.close()
    },
  }
}
