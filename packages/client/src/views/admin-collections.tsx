// The administration's Collections page, as the agreed prototype draws its tab: the shared collections with their
// storage, collection administrators and documents, each opening its page (where it is renamed) and its members and
// roles; a new shared collection made from here. Personal collections are not listed (FR-G-12, FR-A-20). A view.
import type { AdminCollection } from '@homelab/contract/admin-collections'
import { Trans, useLingui } from '@lingui/react/macro'
import { FolderOpen, GitBranch, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, Link } from 'react-aria-components'
import { secondary, tableCell, tableHead } from '../ui/styles.ts'
import { collectionHref } from './binding-data.ts'

export interface AdminCollectionsProps {
  readonly collections: readonly AdminCollection[]
  // The "New collection" button and its dialog, from the shell.
  readonly newCollection?: ReactNode
  readonly onRoles: (collection: AdminCollection) => void
}

export const AdminCollections = ({
  collections,
  newCollection,
  onRoles,
}: AdminCollectionsProps) => {
  const { t } = useLingui()
  const adminName = (admin: AdminCollection['admins'][number]) =>
    admin.kind === 'everyone' ? t`Every member` : admin.name
  return (
    <section className="grid gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="mb-0 flex items-center gap-2">
            <FolderOpen size={22} aria-hidden />
            <Trans>Collections</Trans>
          </h1>
          <p className="m-0 text-muted">
            <Trans>
              Shared collections. Personal collections are not listed: an administrator reaches one
              only through emergency access.
            </Trans>
          </p>
        </div>
        {newCollection}
      </header>
      <section
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
        tabIndex={0}
        aria-label={t`Collections`}
        className="overflow-x-auto"
      >
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>
              <th scope="col" className={tableHead}>
                <Trans>Name</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Storage</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Collection admins</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Documents</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <span className="sr-only">{t`Action`}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {collections.map((each) => (
              <tr key={each.id}>
                <td className={tableCell}>
                  <Link href={collectionHref(each.id)} className="text-accent hover:underline">
                    {each.name}
                  </Link>
                </td>
                <td className={`${tableCell} whitespace-nowrap`}>
                  {each.storage === 'git' ? (
                    <span className="inline-flex items-center gap-1">
                      <GitBranch size={14} aria-hidden />
                      <Trans>Git repository</Trans>
                    </span>
                  ) : (
                    <Trans>Database</Trans>
                  )}
                </td>
                <td className={tableCell}>
                  {each.admins.length === 0 ? (
                    <span className="text-muted">
                      <Trans>none, falls to administrators</Trans>
                    </span>
                  ) : (
                    each.admins.map(adminName).join(', ')
                  )}
                </td>
                <td className={tableCell}>{each.documents}</td>
                <td className={`${tableCell} text-end`}>
                  <Button
                    onPress={() => {
                      onRoles(each)
                    }}
                    aria-label={t`Members and roles of ${each.name}`}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap ${secondary}`}
                  >
                    <Users size={16} aria-hidden />
                    <Trans>Members and roles</Trans>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {collections.length === 0 ? (
          <p className="mt-3 mb-0 text-muted">
            <Trans>No shared collection yet.</Trans>
          </p>
        ) : null}
      </section>
    </section>
  )
}
