// The home page; its content arrives with the S1 screens (step 12).
import { Trans } from '@lingui/react/macro'
import { createFileRoute } from '@tanstack/react-router'

const Home = () => (
  <h1>
    <Trans>Your collections</Trans>
  </h1>
)

export const Route = createFileRoute('/')({ component: Home })
