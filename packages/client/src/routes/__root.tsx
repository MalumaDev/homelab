// The shell around every screen: the top bar with the member's menu, the reload prompt, and the
// member's language and theme applied to the page (FR-G-13, FR-F-12).
import type { Language, Theme } from '@homelab/contract/identity'
import { Trans } from '@lingui/react/macro'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, createRootRoute, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { RouterProvider } from 'react-aria-components'
import { api, useStaleRelease } from '../api/client.ts'
import { activate } from '../i18n/i18n.ts'
import { AccountMenu } from '../shell/account-menu.tsx'
import { applyTheme } from '../shell/theme.ts'
import { ReloadPrompt } from '../ui/reload-prompt.tsx'

// The provider's own session stays (FR-A-05), so the next sign-in asks it to show its login.
const signOut = () => {
  void api.signOut().then(() => {
    window.location.assign('/auth/login?prompt=login')
  })
}

const Shell = () => {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const queryClient = useQueryClient()
  const router = useRouter()
  const language = me.data?.language
  const theme = me.data?.theme
  useEffect(() => {
    if (language !== undefined) void activate(language)
  }, [language])
  useEffect(() => {
    if (theme !== undefined) applyTheme(theme)
  }, [theme])
  const chooseLanguage = (chosen: Language) => {
    void api.setLanguage(chosen).then(async () => {
      await activate(chosen)
      await queryClient.invalidateQueries({ queryKey: ['me'] })
    })
  }
  const chooseTheme = (chosen: Theme) => {
    applyTheme(chosen)
    void api.setTheme(chosen).then(async () => queryClient.invalidateQueries({ queryKey: ['me'] }))
  }
  // React Aria's links navigate through the router, without reloading the page.
  return (
    <RouterProvider
      navigate={(to) => {
        void router.navigate({ to })
      }}
      useHref={(to) => router.buildLocation({ to }).href}
    >
      <header className="flex min-h-[52px] items-center gap-2 border-b border-line bg-bg px-4 py-2">
        <span className="flex-1 font-display text-xl">
          <Trans>Knowledge base</Trans>
        </span>
        {me.data === undefined ? null : (
          <AccountMenu
            me={me.data}
            onLanguage={chooseLanguage}
            onTheme={chooseTheme}
            onSignOut={signOut}
          />
        )}
      </header>
      <ReloadPrompt
        stale={useStaleRelease()}
        onReload={() => {
          window.location.reload()
        }}
      />
      <main className="p-7">
        <Outlet />
      </main>
    </RouterProvider>
  )
}

export const Route = createRootRoute({ component: Shell })
