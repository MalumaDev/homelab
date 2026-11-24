// The administration's shared collections (FR-G-12): listed, a new one made, their members and roles changed
// through the dialog their page uses. A container (frontend.md §2).
import type { AdminCollection } from '@homelab/contract/admin-collections'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { CollectionRolesDialog } from '../shell/access.tsx'
import { NewCollectionButton } from '../shell/new-collection-dialog.tsx'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { primary } from '../ui/styles.ts'
import { AdminCollections } from '../views/admin-collections.tsx'
import { adminCollectionsKey, administeredCollection } from '../views/admin-collections-data.ts'

const CollectionsRoute = () => {
  const queryClient = useQueryClient()
  const collections = useQuery({ queryKey: adminCollectionsKey, queryFn: api.adminCollections })
  const [chosen, setChosen] = useState<AdminCollection>()
  return (
    <div className="grid max-w-5xl gap-5">
      {collections.isPending ? <Loading /> : null}
      {collections.isError ? <ErrorNotice error={collections.error} /> : null}
      {collections.data === undefined ? null : (
        <AdminCollections
          collections={collections.data.collections}
          newCollection={
            <NewCollectionButton className={`inline-flex items-center gap-1.5 ${primary}`} />
          }
          onRoles={setChosen}
        />
      )}
      {chosen === undefined ? null : (
        <CollectionRolesDialog
          collection={administeredCollection(chosen)}
          isOpen
          onClose={() => {
            setChosen(undefined)
            void queryClient.invalidateQueries({ queryKey: adminCollectionsKey })
          }}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/collections')({ component: CollectionsRoute })
