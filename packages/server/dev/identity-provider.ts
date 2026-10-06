// The identity provider of local development (decision-12 point 4): synthetic accounts, a page to pick
// one. `pnpm --filter @homelab/server dev:idp`; never part of a release.
import { startProvider, type Account } from '../src/test/oidc-provider.ts'

const accounts = new Map<string, Account>([
  ['ada', { name: 'Ada Example', email: 'ada@example.test', groups: ['staff'] }],
  ['grace', { name: 'Grace Example', email: 'grace@example.test', groups: ['kb-admins'] }],
])

const { issuer } = await startProvider({
  port: Number(process.env['DEV_IDP_PORT'] ?? '9000'),
  publicUrl: process.env['HOMELAB_PUBLIC_URL'] ?? 'http://localhost:8080',
  accounts,
  signInAs: () => undefined,
})
console.log(`development identity provider at ${issuer}`)
