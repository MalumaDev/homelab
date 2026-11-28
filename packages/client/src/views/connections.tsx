// The desktop app's connections (FR-G-26): this computer and the servers the person added, each opened in a window
// of its own with its own sign-in; added, renamed, removed. A view: it renders what it is given (frontend.md §2).
import { Trans, useLingui } from '@lingui/react/macro'
import { Monitor, Server } from 'lucide-react'
import { useState } from 'react'
import { Button, Form, Input, Label, TextField } from 'react-aria-components'
import { AccessDialog } from './access/access-dialogs.tsx'
import {
  addressHint,
  connectionFields as fields,
  localConnection,
  type Connection,
} from './connections-data.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, danger, primary, secondary, tableCell } from '../ui/styles.ts'

export interface ConnectionsProps {
  readonly connections: readonly Connection[]
  readonly onAdd: (name: string, url: string) => void
  readonly onRename: (id: string, name: string) => void
  readonly onRemove: (id: string) => void
  readonly onOpen: (id: string) => void
  readonly error?: unknown
}

const text = (form: FormData, name: string): string => {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

export const Connections = ({
  connections,
  onAdd,
  onRename,
  onRemove,
  onOpen,
  error,
}: ConnectionsProps) => {
  const { t } = useLingui()
  const [renaming, setRenaming] = useState<Connection>()
  const [removing, setRemoving] = useState<Connection>()
  const close = () => {
    setRenaming(undefined)
    setRemoving(undefined)
  }
  return (
    <section className="mx-auto grid max-w-3xl gap-5 p-4">
      <div>
        <h1 className="mb-1">
          <Trans>Connections</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            Each opens in a window of its own, with its own sign-in. Switch between them from the
            Connections menu.
          </Trans>
        </p>
      </div>
      <table className="w-full border-collapse text-[14px]">
        <tbody>
          <tr>
            <td className={tableCell}>
              <div className="flex items-center gap-2 font-semibold">
                <Monitor size={16} aria-hidden />
                <Trans>This computer</Trans>
              </div>
              <div className="text-[13px] text-muted">
                <Trans>Your own collections, with no server</Trans>
              </div>
            </td>
            <td className={`${tableCell} text-right whitespace-nowrap`}>
              <Button
                className={secondary}
                onPress={() => {
                  onOpen(localConnection)
                }}
                aria-label={t`Open This computer`}
              >
                <Trans>Open</Trans>
              </Button>
            </td>
          </tr>
          {connections.map((connection) => (
            <tr key={connection.id}>
              <td className={tableCell}>
                <div className="flex items-center gap-2 font-semibold">
                  <Server size={16} aria-hidden />
                  {connection.name}
                </div>
                <div className="font-mono text-[13px] text-muted [overflow-wrap:anywhere]">
                  {connection.url}
                </div>
              </td>
              <td className={`${tableCell} text-right whitespace-nowrap`}>
                <div className="flex justify-end gap-2">
                  <Button
                    className={secondary}
                    onPress={() => {
                      onOpen(connection.id)
                    }}
                    aria-label={t`Open ${connection.name}`}
                  >
                    <Trans>Open</Trans>
                  </Button>
                  <Button
                    className={secondary}
                    onPress={() => {
                      setRenaming(connection)
                    }}
                    aria-label={t`Rename ${connection.name}`}
                  >
                    <Trans>Rename</Trans>
                  </Button>
                  <Button
                    className={danger}
                    onPress={() => {
                      setRemoving(connection)
                    }}
                    aria-label={t`Remove ${connection.name}`}
                  >
                    <Trans>Remove</Trans>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Form
        className="grid max-w-xl gap-3 rounded-panel border border-line p-4"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          onAdd(text(form, fields.name), text(form, fields.url))
          event.currentTarget.reset()
        }}
      >
        <h2 className="m-0 text-[16px]">
          <Trans>Add a server</Trans>
        </h2>
        <TextField name={fields.name} isRequired maxLength={100} className="grid gap-1">
          <Label>
            <Trans>Name</Trans>
          </Label>
          <Input className={control} />
        </TextField>
        <TextField name={fields.url} type="url" isRequired maxLength={2000} className="grid gap-1">
          <Label>
            <Trans>Address</Trans>
          </Label>
          <Input className={control} placeholder={addressHint} />
        </TextField>
        <div>
          <Button type="submit" className={primary}>
            <Trans>Add</Trans>
          </Button>
        </div>
      </Form>
      {error === undefined ? null : <ErrorNotice error={error} />}
      <AccessDialog
        heading={t`Rename ${renaming?.name ?? ''}`}
        isOpen={renaming !== undefined}
        onClose={close}
      >
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (renaming !== undefined)
              onRename(renaming.id, text(new FormData(event.currentTarget), fields.name))
            close()
          }}
        >
          <TextField
            name={fields.name}
            isRequired
            maxLength={100}
            defaultValue={renaming?.name ?? ''}
            className="grid gap-1"
          >
            <Label>
              <Trans>Name</Trans>
            </Label>
            <Input className={control} />
          </TextField>
          <div className="flex justify-end gap-2">
            <Button className={secondary} onPress={close}>
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" className={primary}>
              <Trans>Rename</Trans>
            </Button>
          </div>
        </Form>
      </AccessDialog>
      <AccessDialog
        heading={t`Remove ${removing?.name ?? ''}?`}
        isOpen={removing !== undefined}
        onClose={close}
      >
        <p className="m-0 text-[14px]">
          <Trans>
            Everything the app kept for it goes, its sign-in included. Nothing changes on the
            server.
          </Trans>
        </p>
        <div className="flex justify-end gap-2">
          <Button className={secondary} onPress={close}>
            <Trans>Cancel</Trans>
          </Button>
          <Button
            className={danger}
            onPress={() => {
              if (removing !== undefined) onRemove(removing.id)
              close()
            }}
          >
            <Trans>Remove</Trans>
          </Button>
        </div>
      </AccessDialog>
    </section>
  )
}
