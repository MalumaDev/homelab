// "New collection" as a button and its dialog (FR-B-01, FR-B-16), as in the agreed prototype: from the sidebar and
// from a first-time home; once made, the collection opens. A container (frontend.md §2).
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from 'react-aria-components'
import { api } from '../api/client.ts'
import { gitRefused, useCapabilities } from './capabilities.ts'
import { AccessDialog } from '../views/access/access-dialogs.tsx'
import { NewCollection } from '../views/new-collection.tsx'
import { useDirectory } from './access.tsx'

export const NewCollectionButton = ({ className }: { readonly className: string }) => {
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const search = useDirectory(true)
  const capabilities = useCapabilities()
  const create = useMutation({
    mutationFn: api.createCollection,
    // Refused for want of git: what the computer has now is said in the dialog (FR-G-25).
    onError: async (error) => {
      if (gitRefused(error)) await capabilities.refetch()
    },
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: ['collections'] })
      setOpen(false)
      await navigate({ to: '/collections/$collectionId', params: { collectionId: id } })
    },
  })
  return (
    <>
      <Button
        onPress={() => {
          setOpen(true)
          // Git may have been installed since it was last asked.
          void capabilities.refetch()
        }}
        className={className}
      >
        <Plus size={16} aria-hidden />
        <Trans>New collection</Trans>
      </Button>
      <AccessDialog
        heading={t`New collection`}
        isOpen={open}
        onClose={() => {
          setOpen(false)
        }}
        // Only an administrator chooses a kind, storage and access: anyone else gives a name alone.
        narrow={me.data?.isAdmin !== true}
      >
        <NewCollection
          isAdmin={me.data?.isAdmin === true}
          search={search}
          local={capabilities.data?.local === true}
          {...(capabilities.data === undefined ? {} : { git: capabilities.data.git })}
          onCreate={(collection) => {
            create.mutate(collection)
          }}
          onCancel={() => {
            setOpen(false)
          }}
          {...(create.isError && !gitRefused(create.error) ? { error: create.error } : {})}
        />
      </AccessDialog>
    </>
  )
}
