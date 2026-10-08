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
  // What a member may not read answers as if it did not exist (FR-A-11).
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div role="alert">
        <Trans>Not found: it does not exist, or you may not open it.</Trans>
      </div>
    )
  }
  return (
    <div role="alert">
      <Trans>Something went wrong.</Trans>{' '}
      {requestId === '' ? null : (
        <Trans>If it happens again, give this code to an administrator: {requestId}</Trans>
      )}
    </div>
  )
}
