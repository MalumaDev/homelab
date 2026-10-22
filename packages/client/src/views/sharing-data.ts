// Values the sharing views need that are not words of the interface (frontend.md: the translation lint
// checks every word of the views).

// The code of a revoked or unknown link (FR-A-17).
export const shareGone = 'share_gone'

// The address of a public link (FR-A-16).
export const linkAddress = (origin: string, token: string): string => `${origin}/s/${token}`

// A date as the member's language writes it.
export const shortDate = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso))

export const documentHref = (id: string): string => `/documents/${encodeURIComponent(id)}`

// A personal collection's request to be made shared, and the administration's waiting ones (FR-B-21), as cached.
export const sharingRequestKey = (collectionId: string) => ['sharing-request', collectionId]
export const sharingRequestsKey = ['sharing-requests']
