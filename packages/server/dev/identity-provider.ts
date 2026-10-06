// The identity provider of local development (decision-12 point 4): synthetic accounts, a page to pick
// one. `pnpm --filter @homelab/server dev:idp`; never part of a release.
import { developmentAccounts, startProvider } from '../src/test/oidc-provider.ts'

const { issuer } = await startProvider({
  port: Number(process.env['DEV_IDP_PORT'] ?? '9000'),
  host: process.env['DEV_IDP_HOST'] ?? '127.0.0.1',
  publicUrl: process.env['HOMELAB_PUBLIC_URL'] ?? 'http://localhost:8080',
  accounts: developmentAccounts,
  signInAs: () => undefined,
})
console.log(`development identity provider at ${issuer}`)
