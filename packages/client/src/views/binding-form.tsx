// Binding a git collection to a branch and a folder of a repository, or changing its binding (FR-G-01, FR-G-04), as
// the agreed prototype draws it: the address, the branch, the folder, a credential the member may use, each
// member's own first or not, the agents' files written into the folder or not (FR-G-15); once made, the address and the secret the git host calls with, shown this once. A view.
import type { Credential } from '@homelab/contract/credentials'
import { Trans, useLingui } from '@lingui/react/macro'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import {
  Button,
  CheckboxButton,
  CheckboxField,
  Form,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  TextField,
} from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, danger, menuItem, primary, secondary } from '../ui/styles.ts'
import { AccessDialog } from './access/access-dialogs.tsx'
import { addressExample, emptyDraft, type BindingDraft } from './binding-data.ts'

export interface BindingFormProps {
  readonly heading: string
  readonly isOpen: boolean
  readonly onClose: () => void
  // The credentials the member may use.
  readonly credentials: readonly Credential[]
  // The binding as it is, when it is changed.
  readonly initial?: BindingDraft | undefined
  // Once made: where the git host calls and the secret it signs with, shown this once.
  readonly made?: { readonly hookAddress: string; readonly hookSecret: string } | undefined
  readonly isSaving: boolean
  readonly error?: unknown
  readonly onSave: (draft: BindingDraft) => void
  readonly onRemove?: (() => void) | undefined
}

export const BindingForm = ({
  heading,
  isOpen,
  onClose,
  credentials,
  initial,
  made,
  isSaving,
  error,
  onSave,
  onRemove,
}: BindingFormProps) => {
  const { t } = useLingui()
  const [draft, setDraft] = useState<BindingDraft>(initial ?? emptyDraft)
  const agentFilesHelp = useId()
  const set = (change: Partial<BindingDraft>) => {
    setDraft((before) => ({ ...before, ...change }))
  }
  return (
    <AccessDialog heading={heading} isOpen={isOpen} onClose={onClose}>
      {made === undefined ? (
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            onSave(draft)
          }}
        >
          <TextField
            value={draft.address}
            onChange={(address) => {
              set({ address })
            }}
            isRequired
            className="grid gap-1"
          >
            <Label>
              <Trans>Repository address</Trans>
            </Label>
            <Input className={control} placeholder={addressExample} />
          </TextField>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              value={draft.branch}
              onChange={(branch) => {
                set({ branch })
              }}
              className="grid gap-1"
            >
              <Label>
                <Trans>Branch</Trans>
              </Label>
              <Input className={control} />
            </TextField>
            <TextField
              value={draft.folder}
              onChange={(folder) => {
                set({ folder })
              }}
              className="grid gap-1"
            >
              <Label>
                <Trans>Folder</Trans>
              </Label>
              <Input className={control} />
            </TextField>
          </div>
          {credentials.length === 0 ? (
            <p className="m-0 text-[14px]">
              <Trans>
                You have no credential you can use. Add one first, from Your git credentials in the
                account menu.
              </Trans>
            </p>
          ) : (
            <Select
              value={draft.credentialId === '' ? null : draft.credentialId}
              onChange={(key) => {
                set({ credentialId: typeof key === 'string' ? key : '' })
              }}
              placeholder={t`Choose a credential`}
              isRequired
              className="grid gap-1"
            >
              <Label>
                <Trans>Credential</Trans>
              </Label>
              <Button className={`${control} flex items-center justify-between gap-2 text-left`}>
                <SelectValue />
                <ChevronDown size={16} aria-hidden />
              </Button>
              <Popover className="min-w-64 rounded-panel border border-line bg-raised p-1 shadow-raise">
                <ListBox className="text-[14px] outline-none">
                  {credentials.map((credential) => (
                    <ListBoxItem
                      key={credential.id}
                      id={credential.id}
                      textValue={credential.name}
                      className={menuItem}
                    >
                      {credential.kind === 'ssh' ? (
                        <Trans>SSH key “{credential.name}”</Trans>
                      ) : (
                        <Trans>HTTPS token “{credential.name}”</Trans>
                      )}
                    </ListBoxItem>
                  ))}
                </ListBox>
              </Popover>
            </Select>
          )}
          <CheckboxField
            isSelected={draft.perMember}
            onChange={(perMember) => {
              set({ perMember })
            }}
          >
            <CheckboxButton className="group flex items-start gap-2 text-[14px]">
              <span
                aria-hidden
                className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[3px] border border-control group-data-selected:bg-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
              />
              <Trans>
                Push with each member’s own credential when they have one, this one otherwise
              </Trans>
            </CheckboxButton>
          </CheckboxField>
          <CheckboxField
            isSelected={draft.agentFiles}
            onChange={(agentFiles) => {
              set({ agentFiles })
            }}
            aria-describedby={agentFilesHelp}
          >
            <CheckboxButton className="group flex items-start gap-2 text-[14px]">
              <span
                aria-hidden
                className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[3px] border border-control group-data-selected:bg-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
              />
              <Trans>
                Write an MCP configuration and instructions for agents beside the documents
              </Trans>
            </CheckboxButton>
          </CheckboxField>
          <p id={agentFilesHelp} className="m-0 -mt-2 ps-6 text-[13px] text-muted">
            <Trans>
              .mcp.json and AGENTS.md, with this system’s address: each agent reads its member’s
              token from HOMELAB_TOKEN, never a token in the repository.
            </Trans>
          </p>
          <p className="m-0 text-[13px] text-muted">
            <Trans>
              Bound only when the folder or the collection holds no document: the files come in, or
              the documents go out. The repository’s history is never rewritten.
            </Trans>
          </p>
          {error === undefined ? null : <ErrorNotice error={error} />}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              className={primary}
              isDisabled={isSaving || credentials.length === 0}
            >
              {initial === undefined ? <Trans>Connect</Trans> : <Trans>Save</Trans>}
            </Button>
            <Button className={secondary} onPress={onClose}>
              <Trans>Cancel</Trans>
            </Button>
            {onRemove === undefined ? null : (
              <Button className={danger} onPress={onRemove}>
                <Trans>Remove the binding</Trans>
              </Button>
            )}
          </div>
        </Form>
      ) : (
        <div className="grid gap-3 text-[14px]">
          <output className="block">
            <Trans>Connected: the documents and the repository are in step.</Trans>
          </output>
          <p className="m-0">
            <Trans>
              To bring changes in as soon as they are pushed, add a webhook at your git host with
              this address and secret. The secret is shown this once.
            </Trans>
          </p>
          <dl className="m-0 grid gap-2">
            <div className="grid gap-0.5">
              <dt className="text-muted">
                <Trans>Webhook address</Trans>
              </dt>
              <dd className="m-0 break-all">
                <code>{made.hookAddress}</code>
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-muted">
                <Trans>Secret</Trans>
              </dt>
              <dd className="m-0 break-all">
                <code>{made.hookSecret}</code>
              </dd>
            </div>
          </dl>
          <div>
            <Button className={primary} onPress={onClose}>
              <Trans>Done</Trans>
            </Button>
          </div>
        </div>
      )}
    </AccessDialog>
  )
}
