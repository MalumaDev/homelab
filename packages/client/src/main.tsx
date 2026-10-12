// Starts the client: languages, server state and routes (decision-6, decision-14).
// First: it sets how every schema is made.
import '@homelab/contract/browser'
import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ApiError } from './api/api.ts'
import { activate } from './i18n/i18n.ts'
import './ui/app.css'
import { routeTree } from './routeTree.gen.ts'

const router = createRouter({ routeTree })

// A refusal does not change by asking again; only a failure of the server or the network is retried.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status < 500) && failures < 3,
    },
  },
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// English until the member's own choice arrives (FR-G-13).
await activate('en')
const root = document.querySelector('#root')
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <I18nProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </I18nProvider>
    </StrictMode>,
  )
}
