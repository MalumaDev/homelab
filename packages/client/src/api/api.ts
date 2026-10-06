// The one way the client talks to the server (frontend.md §3): the error shape, the request ID, and
// the release guard (NFR-044). Responses are typed by the contract and not validated again here: the
// server already checks every one before it leaves (decision-15 point 4).
import type { ErrorResponse } from '@homelab/contract/errors'

type Fetcher = (path: string, init: RequestInit) => Promise<Response>

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly violations: ErrorResponse['violations']
  readonly requestId: string

  // Read field by field from the server's error shape (interfaces.md, Errors).
  constructor(status: number, body: unknown) {
    super(`${status} ${text(field(body, 'code'))}`)
    const violations = field(body, 'violations')
    this.status = status
    this.code = text(field(body, 'code'))
    this.violations = Array.isArray(violations)
      ? violations.map((item: unknown) => ({
          path: text(field(item, 'path')),
          code: text(field(item, 'code')),
        }))
      : []
    this.requestId = text(field(body, 'requestId'))
  }
}

// The server runs a newer release than this page: reload before calling it again.
export class StaleRelease extends Error {}

interface ApiOptions {
  readonly release: string
  readonly fetcher?: Fetcher
  readonly onStale?: (served: string) => void
}

export const createApi = ({ release, fetcher = fetch, onStale }: ApiOptions) => {
  let stale = false

  const request = async <Answer>(method: string, path: string, body?: unknown): Promise<Answer> => {
    if (stale) throw new StaleRelease()
    const response = await fetcher(path, {
      method,
      credentials: 'same-origin',
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    })
    const served = response.headers.get('x-release')
    if (served !== null && served !== release) {
      stale = true
      onStale?.(served)
      throw new StaleRelease()
    }
    const parsed: unknown = response.status === 204 ? undefined : await response.json()
    if (!response.ok) throw new ApiError(response.status, parsed)
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the trust boundary of decision-15 point 4: the server validated this answer against the contract
    return parsed as Answer
  }

  return {
    get: async <Answer>(path: string) => request<Answer>('GET', path),
    post: async <Answer>(path: string, body: unknown) => request<Answer>('POST', path, body),
    put: async <Answer>(path: string, body: unknown) => request<Answer>('PUT', path, body),
  }
}
