// A bound part's mark on its page (FR-B-02, FR-G-17), a git collection's or a database collection's subtree's on its
// bound document: bound, its details and "Check for updates now", and for whoever may change the binding its
// settings; not bound, a git collection's plain mark, and "Connect to git…" for whoever may bind it (FR-G-01): the
// system's administrators for a shared collection, its owner for a personal one. A container.
import type { BindingChange } from '@homelab/contract/bindings'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Button } from 'react-aria-components'
import { ApiError, type BindingTarget } from '../api/api.ts'
import { api } from '../api/client.ts'
import { GitMark } from '../ui/git-mark.tsx'
import { secondary } from '../ui/styles.ts'
import { bindingKeyOf, changeOf, hookAddress } from '../views/binding-data.ts'
import { BindingForm } from '../views/binding-form.tsx'
import { credentialsKey } from '../views/credentials-data.ts'
import { listKeyOf } from './tree-data.ts'
import { GitBinding } from '../views/git-binding.tsx'

// A check's outcomes, by name: words the view says, not these.
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const checkedOutcome = 'checked'
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const failedOutcome = 'failed'

export const GitBindingMark = ({
  target,
  name,
  mayBind,
  connecting,
  onConnectingDone,
}: {
  readonly target: BindingTarget
  readonly name: string
  readonly mayBind: boolean
  // Connecting asked from elsewhere, a document's actions' menu: no button of its own then.
  readonly connecting?: boolean
  readonly onConnectingDone?: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const bindingKey = bindingKeyOf(target.id)
  const binding = useQuery({
    queryKey: bindingKey,
    queryFn: async () => api.binding(target),
    retry: false,
  })
  const [editingHere, setEditingHere] = useState(false)
  const outside = connecting !== undefined
  const editing = editingHere || connecting === true
  const setEditing = (open: boolean) => {
    setEditingHere(open)
    if (!open) onConnectingDone?.()
  }
  const credentials = useQuery({
    queryKey: credentialsKey,
    queryFn: api.credentials,
    enabled: editing,
  })
  const [wait, setWait] = useState<number>()
  const [outcome, setOutcome] = useState<'checked' | 'failed'>()
  const [made, setMade] = useState<{ hookAddress: string; hookSecret: string }>()
  const changed = async () => {
    await queryClient.invalidateQueries({ queryKey: bindingKey })
    // The documents brought in, under the collection or the bound document.
    await queryClient.invalidateQueries({
      queryKey: listKeyOf(target.id, target.kind === 'collections'),
    })
  }
  const check = useMutation({
    mutationFn: async () => api.checkBinding(target),
    onSuccess: async () => {
      setOutcome(checkedOutcome)
      await changed()
    },
    onError: (error) => {
      const left =
        error instanceof ApiError && error.status === 429 ? error.violations[0]?.limit : undefined
      if (left === undefined) setOutcome(failedOutcome)
      else setWait(left)
    },
  })
  const bound = binding.data !== undefined
  const save = useMutation({
    mutationFn: async (change: BindingChange) =>
      bound ? api.changeBinding(target, change) : api.bind(target, change),
    onSuccess: async (answer) => {
      if (answer !== undefined)
        setMade({
          hookAddress: hookAddress(window.location.origin, answer.id),
          hookSecret: answer.hookSecret,
        })
      else setEditing(false)
      await changed()
    },
  })
  const unbind = useMutation({
    mutationFn: async () => api.unbind(target),
    onSuccess: async () => {
      setEditing(false)
      await changed()
    },
  })
  // The wait told counts down to the moment a check may be asked again.
  useEffect(() => {
    if (wait === undefined) return undefined
    const tick = setTimeout(() => {
      setWait(wait > 1 ? wait - 1 : undefined)
    }, 1000)
    return () => {
      clearTimeout(tick)
    }
  }, [wait])
  const details = binding.data?.details
  const form = (
    <BindingForm
      // A fresh form each time it opens, from the binding as it is.
      key={String(editing)}
      heading={bound ? t`Git binding of “${name}”` : t`Connect “${name}” to git`}
      isOpen={editing}
      onClose={() => {
        setEditing(false)
        setMade(undefined)
        save.reset()
      }}
      credentials={credentials.data?.credentials ?? []}
      initial={
        binding.data === undefined || details == null
          ? undefined
          : {
              address: binding.data.address,
              branch: binding.data.branch,
              folder: details.folder,
              credentialId: '',
              perMember: details.perMember,
              agentFiles: details.agentFiles,
            }
      }
      made={made}
      isSaving={save.isPending}
      error={save.error ?? unbind.error ?? undefined}
      onSave={(draft) => {
        save.mutate(changeOf(draft))
      }}
      onRemove={
        bound
          ? () => {
              unbind.mutate()
            }
          : undefined
      }
    />
  )
  if (binding.data === undefined)
    return (
      <>
        {target.kind === 'collections' ? <GitMark /> : null}
        {mayBind && binding.isError && !outside ? (
          <Button
            className={secondary}
            onPress={() => {
              setEditing(true)
            }}
          >
            <Trans>Connect to git…</Trans>
          </Button>
        ) : null}
        {form}
      </>
    )
  return (
    <>
      <GitBinding
        name={name}
        binding={binding.data}
        // As of the binding read last: its times are said from then.
        now={new Date(binding.dataUpdatedAt)}
        checking={check.isPending}
        wait={wait}
        outcome={outcome}
        onCheck={() => {
          setOutcome(undefined)
          check.mutate()
        }}
        {...(details == null
          ? {}
          : {
              onSettings: () => {
                setEditing(true)
              },
            })}
      />
      {form}
    </>
  )
}
