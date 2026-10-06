// Loading and errors, the same everywhere: an error shows a message and the request ID, never a stack
// trace (frontend.md §3, NFR-042).
import { Trans } from '@lingui/react/macro'
import { ApiError } from '../api/api.ts'

export const Loading = () => (
  <output>
    <Trans>Loading…</Trans>
  </output>
)

export const ErrorNotice = ({ error }: { readonly error: unknown }) => {
  const requestId = error instanceof ApiError ? error.requestId : ''
  return (
    <div role="alert">
      <Trans>Something went wrong.</Trans>{' '}
      {requestId === '' ? null : (
        <Trans>If it happens again, give this code to an administrator: {requestId}</Trans>
      )}
    </div>
  )
}
