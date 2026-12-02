// The shell around every screen: the top bar with the member's menu, the sidebar with the trees, the
// reload prompt, and the member's language, theme and long titles applied to the page (FR-G-13,
// FR-F-06, FR-F-11, FR-F-12).
import type { Density, Language, Theme, Titles } from '@homelab/contract/identity'
import { useLingui } from '@lingui/react/macro'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, createRootRoute, useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { I18nProvider, Link, RouterProvider } from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { api, useStaleRelease } from '../api/client.ts'
import { activate, browserLanguage } from '../i18n/i18n.ts'
import { AccountMenu } from '../shell/account-menu.tsx'
import { CommandPalette } from '../shell/command-palette.tsx'
import { Notifications } from '../shell/notifications.tsx'
import { settingsKey, useEmojiOn } from '../shell/icon-choice.ts'
import { MenuButton, NavDrawer } from '../shell/nav-drawer.tsx'
import { useNarrow } from '../shell/narrow.ts'
import { useLocal } from '../shell/capabilities.ts'
import { Sidebar } from '../shell/sidebar.tsx'
import { PasswordChangeScreen } from '../shell/sign-in.tsx'
import { currentItem, isPublicPage } from '../shell/tree-data.ts'
import { applyDensity, applyTheme, applyTitles } from '../shell/theme.ts'
import { useAppearance } from '../shell/appearance.ts'
import { EmergencyBanner } from '../shell/emergency.tsx'
import type { Appearance } from '@homelab/contract/appearance'
import { Brand } from '../ui/brand.tsx'
import { ReloadPrompt } from '../ui/reload-prompt.tsx'
import { signInAddress } from '../views/sign-in-data.ts'

// The provider's own session stays (FR-A-05), so signing in again asks it to show its login.
const signOut = () => {
  void api.signOut().then(() => {
    window.location.assign('/signed-out')
  })
}

const Shell = ({ appearance }: { readonly appearance: Appearance | undefined }) => {
  const { t, i18n } = useLingui()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  // No session, or one gone while the page was open: to the sign-in page and back, never a page of errors (the
  // critique of 2026-12-01). The server sends a page asked for with no session there itself; this covers the rest.
  const signedOutNow = me.error instanceof ApiError && me.error.status === 401
  useEffect(() => {
    if (signedOutNow)
      window.location.assign(signInAddress(`${window.location.pathname}${window.location.search}`))
  }, [signedOutNow])
  const local = useLocal()
  const queryClient = useQueryClient()
  const router = useRouter()
  const language = me.data?.language
  const theme = me.data?.theme
  const titles = me.data?.titles
  const density = me.data?.density
  // The open collection or document, marked in the tree.
  const page = useRouterState({ select: (state) => state.location.pathname })
  const current = currentItem(page)
  const narrow = useNarrow()
  const [navOpen, setNavOpen] = useState(false)
  // Going to another page closes the drawer.
  const [navPage, setNavPage] = useState(page)
  if (navPage !== page) {
    setNavPage(page)
    setNavOpen(false)
  }
  useEffect(() => {
    if (language !== undefined) void activate(language)
  }, [language])
  useEffect(() => {
    if (theme !== undefined) applyTheme(theme)
  }, [theme])
  useEffect(() => {
    if (titles !== undefined) applyTitles(titles)
  }, [titles])
  useEffect(() => {
    if (density !== undefined) applyDensity(density)
  }, [density])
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
  const chooseDensity = (chosen: Density) => {
    applyDensity(chosen)
    void api
      .setDensity(chosen)
      .then(async () => queryClient.invalidateQueries({ queryKey: ['me'] }))
  }
  // A temporary password is changed before anything else (FR-A-22): nothing else is asked meanwhile.
  const changing = me.data?.mustChangePassword === true
  const stale = useStaleRelease()
  const emoji = useEmojiOn(me.data !== undefined && !changing)
  const settings = useQuery({
    queryKey: settingsKey,
    queryFn: api.settings,
    enabled: me.data !== undefined && !changing,
  })
  const chooseEmoji = (on: boolean) => {
    void api
      .setSettings({ emoji: on })
      .then(async () => queryClient.invalidateQueries({ queryKey: settingsKey }))
  }
  if (changing)
    return (
      <I18nProvider locale={i18n.locale}>
        <main className="min-h-screen bg-bg">
          <header className="flex min-h-[52px] items-center border-b border-line px-4 py-2">
            {appearance === undefined ? null : <Brand {...appearance} />}
          </header>
          <PasswordChangeScreen onSignOut={signOut} />
        </main>
      </I18nProvider>
    )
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
        {/* The keyboard's way past the top bar and the tree, first on every page (WCAG 2.4.1). */}
        <a
          href="#content"
          className="sr-only rounded-control bg-raised px-3 py-2 text-[14px] font-semibold text-ink shadow-raise focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:outline-none focus:ring-2 focus:ring-accent"
        >
          {t`Skip to content`}
        </a>
        <header className="flex min-h-[52px] items-center gap-2 border-b border-line bg-bg px-4 py-2 print:hidden">
          {narrow ? (
            <MenuButton
              open={navOpen}
              onOpen={() => {
                setNavOpen(true)
              }}
            />
          ) : null}
          <span className="flex min-w-0 flex-1">
            {/* The name goes home, as a site's does (the owner's live session of 2026-12-01). */}
            {appearance === undefined ? null : (
              <Link
                href="/"
                className="min-w-0 rounded-control text-ink no-underline outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Brand {...appearance} />
              </Link>
            )}
          </span>
          {me.data === undefined ? null : (
            <CommandPalette
              language={me.data.language}
              theme={me.data.theme}
              narrow={narrow}
              onLanguage={chooseLanguage}
              onTheme={chooseTheme}
            />
          )}
          {me.data === undefined ? null : <Notifications />}
          {me.data === undefined ? null : (
            <AccountMenu
              me={me.data}
              onLanguage={chooseLanguage}
              onTheme={chooseTheme}
              onTitles={chooseTitles}
              onDensity={chooseDensity}
              onSignOut={signOut}
              emoji={emoji}
              onEmoji={chooseEmoji}
              sharingApproval={settings.data?.sharingApproval ?? true}
              onSharingApproval={(on) => {
                void api
                  .setSettings({ sharingApproval: on })
                  .then(async () => queryClient.invalidateQueries({ queryKey: settingsKey }))
              }}
              local={local}
            />
          )}
        </header>
        {me.data?.isAdmin === true && !local ? <EmergencyBanner isAdmin /> : null}
        <ReloadPrompt
          stale={stale}
          onReload={() => {
            window.location.reload()
          }}
        />
        <div className="flex">
          <NavDrawer
            narrow={narrow}
            open={navOpen}
            onOpenChange={setNavOpen}
            label={t`Collections`}
          >
            <Sidebar {...(current === undefined ? {} : { current })} />
          </NavDrawer>
          <main id="content" tabIndex={-1} className="min-w-0 flex-1 p-7 outline-none print:p-0">
            <Outlet />
          </main>
        </div>
      </RouterProvider>
    </I18nProvider>
  )
}

// A share link's page, and the one shown once signed out, stand alone: no session, no top bar, no sidebar
// (FR-A-16); the system's name and logo above them (FR-G-19).
const Public = ({ appearance }: { readonly appearance: Appearance | undefined }) => {
  const { i18n } = useLingui()
  useEffect(() => {
    void activate(browserLanguage())
  }, [])
  return (
    <I18nProvider locale={i18n.locale}>
      <main className="min-h-screen bg-bg">
        <header className="flex min-h-[52px] items-center border-b border-line px-4 py-2">
          {appearance === undefined ? null : <Brand {...appearance} />}
        </header>
        <Outlet />
      </main>
    </I18nProvider>
  )
}

const Root = () => {
  const page = useRouterState({ select: (state) => state.location.pathname })
  const appearance = useAppearance()
  return isPublicPage(page) ? <Public appearance={appearance} /> : <Shell appearance={appearance} />
}

export const Route = createRootRoute({ component: Root })
