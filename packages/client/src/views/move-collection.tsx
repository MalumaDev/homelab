// A collection made on this computer moved onto a server the app is connected to (FR-G-27): which collection, which
// server, where there, told first what stays behind. A view: it renders what it is given (frontend.md §2).
import { Trans, useLingui } from '@lingui/react/macro'
import { useId, useState } from 'react'
import { Button } from 'react-aria-components'
import { AccessDialog } from './access/access-dialogs.tsx'
import type { Connection, MoveTargets } from './connections-data.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, danger, primary, secondary } from '../ui/styles.ts'

interface Named {
  readonly id: string
  readonly name: string
}

export interface MoveCollectionProps {
  // This computer's collections that may still move.
  readonly collections: readonly Named[]
  readonly connections: readonly Connection[]
  // Where on the chosen server the person may create documents; or that they must sign in there first.
  readonly targets?: MoveTargets
  readonly onServer: (connectionId: string) => void
  readonly onSignIn: (connectionId: string) => void
  readonly onMove: (collectionId: string, connectionId: string, targetId: string) => void
  readonly moving?: boolean
  // The collection moved, and where it went.
  readonly moved?: { readonly name: string; readonly url: string }
  readonly error?: unknown
}

const none = ''

export const MoveCollection = ({
  collections,
  connections,
  targets,
  onServer,
  onSignIn,
  onMove,
  moving = false,
  moved,
  error,
}: MoveCollectionProps) => {
  const { t } = useLingui()
  const ids = { collection: useId(), server: useId(), target: useId() }
  const [collection, setCollection] = useState(none)
  const [server, setServer] = useState(none)
  const [target, setTarget] = useState(none)
  const [confirming, setConfirming] = useState(false)
  const chosen = collections.find((each) => each.id === collection)
  const serverName = connections.find((each) => each.id === server)?.name ?? ''
  const places = targets !== undefined && 'collections' in targets ? targets.collections : []
  if (connections.length === 0 || (collections.length === 0 && moved === undefined)) return null
  return (
    <section className="grid max-w-xl gap-3 rounded-panel border border-line p-4">
      <h2 className="m-0 text-[16px]">
        <Trans>Move a collection onto a server</Trans>
      </h2>
      {moved === undefined ? null : (
        <output className="m-0 block text-[14px]">
          <Trans>
            “{moved.name}” is on the server now, and read-only here.{' '}
            <a href={moved.url} target="_blank" rel="noreferrer" className="underline">
              Where it went
            </a>
          </Trans>
        </output>
      )}
      {collections.length === 0 ? null : (
        <>
          <div className="grid gap-1">
            <label htmlFor={ids.collection} className="text-[14px]">
              <Trans>Collection on this computer</Trans>
            </label>
            <select
              id={ids.collection}
              value={collection}
              onChange={(event) => {
                setCollection(event.target.value)
              }}
              className={control}
            >
              <option value={none}>{t`Choose a collection`}</option>
              {collections.map((each) => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <label htmlFor={ids.server} className="text-[14px]">
              <Trans>Server</Trans>
            </label>
            <select
              id={ids.server}
              value={server}
              onChange={(event) => {
                setServer(event.target.value)
                setTarget(none)
                if (event.target.value !== none) onServer(event.target.value)
              }}
              className={control}
            >
              <option value={none}>{t`Choose a server`}</option>
              {connections.map((each) => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
            </select>
          </div>
          {server !== none && targets !== undefined && 'signIn' in targets ? (
            <div className="flex flex-wrap items-center gap-2 text-[14px]">
              <p role="alert" className="m-0">
                <Trans>Sign in to {serverName} first, then choose it again.</Trans>
              </p>
              <Button
                className={secondary}
                onPress={() => {
                  onSignIn(server)
                }}
              >
                <Trans>Open {serverName}</Trans>
              </Button>
            </div>
          ) : null}
          {server !== none && targets !== undefined && 'collections' in targets ? (
            <div className="grid gap-1">
              <label htmlFor={ids.target} className="text-[14px]">
                <Trans>Into its collection</Trans>
              </label>
              <select
                id={ids.target}
                value={target}
                onChange={(event) => {
                  setTarget(event.target.value)
                }}
                className={control}
              >
                <option value={none}>{t`Choose where`}</option>
                {places.map((each) => (
                  <option key={each.id} value={each.id}>
                    {each.name}
                  </option>
                ))}
              </select>
              {places.length === 0 ? (
                <p className="m-0 text-[13px] text-muted">
                  <Trans>There is no collection there where you may create documents.</Trans>
                </p>
              ) : null}
            </div>
          ) : null}
          <div>
            <Button
              className={primary}
              isDisabled={collection === none || server === none || target === none || moving}
              onPress={() => {
                setConfirming(true)
              }}
            >
              <Trans>Move…</Trans>
            </Button>
          </div>
        </>
      )}
      {error === undefined ? null : <ErrorNotice error={error} />}
      <AccessDialog
        heading={t`Move ${chosen?.name ?? ''} onto ${serverName}?`}
        isOpen={confirming}
        onClose={() => {
          setConfirming(false)
        }}
      >
        <p className="m-0 text-[14px]">
          <Trans>
            Its documents, their tree, tags, files and images go. Their history, comments and audit
            stay behind, on this computer. Here the collection becomes read-only, with a link to
            where it went.
          </Trans>
        </p>
        <div className="flex justify-end gap-2">
          <Button
            className={secondary}
            onPress={() => {
              setConfirming(false)
            }}
          >
            <Trans>Cancel</Trans>
          </Button>
          <Button
            className={danger}
            onPress={() => {
              setConfirming(false)
              onMove(collection, server, target)
            }}
          >
            <Trans>Move</Trans>
          </Button>
        </div>
      </AccessDialog>
    </section>
  )
}
