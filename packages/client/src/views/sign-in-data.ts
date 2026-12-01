// The ways in, as data (FR-A-01, FR-A-05, FR-A-22): where to go once signed in, the provider's address, the
// browser's autofill for each field, and a form field read as text.

// Where to go once signed in, from the page's `returnTo`: a path on this site only, else home, as the server's
// own check.
export const returnPath = (search: string, origin: string): string => {
  const asked = new URLSearchParams(search).get('returnTo')
  if (asked === null || !asked.startsWith('/') || asked.startsWith('//') || asked.includes('\\'))
    return '/'
  const target = new URL(asked, origin)
  return target.origin === origin ? `${target.pathname}${target.search}${target.hash}` : '/'
}

// The provider's login: once signed out it asks again who signs in (FR-A-05); else back to the page asked.
export const providerAddress = (signedOut: boolean, back: string): string =>
  signedOut ? '/auth/login?prompt=login' : `/auth/login?returnTo=${encodeURIComponent(back)}`

// What the browser and a password manager fill in each field.
export const autofill = {
  username: 'username',
  current: 'current-password',
  fresh: 'new-password',
  name: 'name',
  off: 'off',
} as const

// A form field's value as text.
export const text = (value: FormDataEntryValue | null): string =>
  typeof value === 'string' ? value : ''

// The sign-in page for one whose session has gone, back to where they were once signed in.
export const signInAddress = (path: string): string =>
  `/sign-in?returnTo=${encodeURIComponent(path)}`
