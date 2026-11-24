// The page shown once signed out (FR-A-05, FR-G-19): the system's name and logo above it, and the way back in, where
// the provider asks who signs in. A view.
import { Trans } from '@lingui/react/macro'
import { LogOut } from 'lucide-react'
import { primary } from '../ui/styles.ts'

export const SignedOut = () => (
  <section className="mx-auto grid max-w-md justify-items-center gap-3 p-10 text-center">
    <LogOut size={32} aria-hidden className="text-muted" />
    <h1>
      <Trans>You are signed out</Trans>
    </h1>
    <a href="/auth/login?prompt=login" className={`inline-flex items-center ${primary}`}>
      <Trans>Sign in again</Trans>
    </a>
  </section>
)
