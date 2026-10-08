// The shell around every screen: the top bar with the member's menu, the sidebar with the trees, the
// reload prompt, and the member's language, theme and long titles applied to the page (FR-G-13,
// FR-F-06, FR-F-11, FR-F-12).
import type { Language, Theme, Titles } from '@homelab/contract/identity'
import { Trans, useLingui } from '@lingui/react/macro'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, createRootRoute, useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { I18nProvider, RouterProvider } from 'react-aria-components'
import { api, useStaleRelease } from '../api/client.ts'
import { activate } from '../i18n/i18n.ts'
import { AccountMenu } from '../shell/account-menu.tsx'
import { Sidebar } from '../shell/sidebar.tsx'
import { currentItem } from '../shell/tree-data.ts'
import { applyTheme, applyTitles } from '../shell/theme.ts'
import { ReloadPrompt } from '../ui/reload-prompt.tsx'

// The provider's own session stays (FR-A-05), so the next sign-in asks it to show its login.
const signOut = () => {
  void api.signOut().then(() => {
    window.location.assign('/auth/login?prompt=login')
  })
}

const Shell = () => {
  const { t, i18n } = useLingui()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const queryClient = useQueryClient()
  const router = useRouter()
  const language = me.data?.language
  const theme = me.data?.theme
  const titles = me.data?.titles
  // The open collection or document, marked in the tree.
  const current = useRouterState({ select: (state) => currentItem(state.location.pathname) })
  useEffect(() => {
    if (language !== undefined) void activate(language)
  }, [language])
  useEffect(() => {
    if (theme !== undefined) applyTheme(theme)
  }, [theme])
  useEffect(() => {
    if (titles !== undefined) applyTitles(titles)
  }, [titles])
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
  const chooseTitles = (chosen: Titles) => {
    applyTitles(chosen)
    void api.setTitles(chosen).then(async () => queryClient.invalidateQueries({ queryKey: ['me'] }))
  }
  // React Aria's links navigate through the router, without reloading the page; its own words (such as
  // a tree's "Expand") follow the member's language, not the browser's.
  return (
    <I18nProvider locale={i18n.locale}>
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
              onTitles={chooseTitles}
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
        <div className="md:flex">
          <nav
            aria-label={t`Collections`}
            className="border-b border-line bg-bg px-2 pb-3 md:min-h-[calc(100vh-52px)] md:w-64 md:shrink-0 md:border-r md:border-b-0"
          >
            <Sidebar {...(current === undefined ? {} : { current })} />
          </nav>
          <main className="min-w-0 flex-1 p-7">
            <Outlet />
          </main>
        </div>
      </RouterProvider>
    </I18nProvider>
  )
}

export const Route = createRootRoute({ component: Shell })
