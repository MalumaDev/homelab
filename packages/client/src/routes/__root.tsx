// The shell around every screen: the language choice and the reload prompt.
import type { Language } from '@homelab/contract/identity'
import { Trans, useLingui } from '@lingui/react/macro'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, createRootRoute, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { RouterProvider } from 'react-aria-components'
import { api, useStaleRelease } from '../api/client.ts'
import { activate } from '../i18n/i18n.ts'

const ReloadPrompt = () =>
  useStaleRelease() ? (
    <div role="alert">
      <Trans>A new version is available. Reload the page to keep working.</Trans>{' '}
      <button
        type="button"
        onClick={() => {
          window.location.reload()
        }}
      >
        <Trans>Reload</Trans>
      </button>
    </div>
  ) : null

const LanguageChoice = ({ current }: { readonly current: Language }) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  return (
    <label>
      <Trans>Language</Trans>{' '}
      <select
        value={current}
        onChange={(event) => {
          const language = event.currentTarget.value === 'it' ? 'it' : 'en'
          void api.setLanguage(language).then(async () => {
            await activate(language)
            await queryClient.invalidateQueries({ queryKey: ['me'] })
          })
        }}
      >
        <option value="en">{t`English`}</option>
        <option value="it">{t`Italian`}</option>
      </select>
    </label>
  )
}

const Shell = () => {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const router = useRouter()
  const language = me.data?.language
  useEffect(() => {
    if (language !== undefined) void activate(language)
  }, [language])
  // React Aria's links navigate through the router, without reloading the page.
  return (
    <RouterProvider
      navigate={(to) => {
        void router.navigate({ to })
      }}
      useHref={(to) => router.buildLocation({ to }).href}
    >
      <header>
        <Trans>Knowledge base</Trans>
        {me.data === undefined ? null : <LanguageChoice current={me.data.language} />}
      </header>
      <ReloadPrompt />
      <main>
        <Outlet />
      </main>
    </RouterProvider>
  )
}

export const Route = createRootRoute({ component: Shell })
