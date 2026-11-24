// The administration's appearance (FR-G-16, FR-G-19): the accent colours, the name and the logo, saved for everyone
// and applied at once. A container (frontend.md §2).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { appearanceKey } from '../shell/appearance.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AdminAppearance } from '../views/admin-appearance.tsx'
import { savedAccents, savedBrand, type Saved } from '../views/admin-appearance-data.ts'

const AppearanceRoute = () => {
  const queryClient = useQueryClient()
  const appearance = useQuery({ queryKey: appearanceKey, queryFn: api.appearance })
  const [saved, setSaved] = useState<Saved>()
  const [error, setError] = useState<unknown>()
  const save = (what: Saved, change: Promise<unknown>) => {
    setSaved(undefined)
    setError(undefined)
    change
      .then(async () => {
        await queryClient.invalidateQueries({ queryKey: appearanceKey })
        setSaved(what)
      })
      .catch(setError)
  }
  return (
    <div className="grid max-w-5xl gap-5">
      {appearance.isPending ? <Loading /> : null}
      {appearance.isError ? <ErrorNotice error={appearance.error} /> : null}
      {appearance.data === undefined ? null : (
        <AdminAppearance
          appearance={appearance.data}
          onAccents={(accents) => {
            save(savedAccents, api.setAccents(accents))
          }}
          onName={(name) => {
            save(savedBrand, api.setSystemName(name))
          }}
          onLogo={(file) => {
            save(savedBrand, api.uploadLogo(file))
          }}
          onRemoveLogo={() => {
            save(savedBrand, api.removeLogo())
          }}
          saved={saved}
          error={error}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/appearance')({ component: AppearanceRoute })
