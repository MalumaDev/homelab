// The release this build belongs to, set by vite.config.ts (NFR-044).
interface ImportMetaEnv {
  readonly VITE_RELEASE: string
}

// Catalogs compiled by @lingui/vite-plugin on import.
declare module '*.po' {
  import type { Messages } from '@lingui/core'
  export const messages: Messages
}
