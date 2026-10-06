// Asks the member to reload when the server runs a newer release than this page (NFR-044).
import { Trans } from '@lingui/react/macro'
import { Button } from 'react-aria-components'

interface ReloadPromptProps {
  readonly stale: boolean
  readonly onReload: () => void
}

export const ReloadPrompt = ({ stale, onReload }: ReloadPromptProps) =>
  stale ? (
    <div role="alert">
      <Trans>A new version is available. Reload the page to keep working.</Trans>{' '}
      <Button onPress={onReload}>
        <Trans>Reload</Trans>
      </Button>
    </div>
  ) : null
