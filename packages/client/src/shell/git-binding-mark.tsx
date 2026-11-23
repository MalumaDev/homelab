// A git collection's mark on its page (FR-B-02, FR-G-17): bound, its details and "Check for updates now", and for
// whoever may change the binding its settings; not bound, the plain mark, and "Connect to git…" for whoever may
// bind it (FR-G-01): the system's administrators for a shared collection, its owner for a personal one.
// A container.
import type { BindingChange } from '@homelab/contract/bindings'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Button } from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { GitMark } from '../ui/git-mark.tsx'
import { secondary } from '../ui/styles.ts'
import { bindingKeyOf, changeOf, hookAddress } from '../views/binding-data.ts'
import { BindingForm } from '../views/binding-form.tsx'
import { credentialsKey } from '../views/credentials-data.ts'
import { GitBinding } from '../views/git-binding.tsx'

// A check's outcomes, by name: words the view says, not these.
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const checkedOutcome = 'checked'
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const failedOutcome = 'failed'

export const GitBindingMark = ({
  collectionId,
  name,
  mayBind,
}: {
  readonly collectionId: string
  readonly name: string
  readonly mayBind: boolean
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const bindingKey = bindingKeyOf(collectionId)
  const binding = useQuery({
    queryKey: bindingKey,
    queryFn: async () => api.binding(collectionId),
    retry: false,
  })
  const [editing, setEditing] = useState(false)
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
    await queryClient.invalidateQueries({ queryKey: ['documents', collectionId] })
  }
  const check = useMutation({
    mutationFn: async () => api.checkBinding(collectionId),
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
      bound ? api.changeBinding(collectionId, change) : api.bind(collectionId, change),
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
    mutationFn: async () => api.unbind(collectionId),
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
        <GitMark />
        {mayBind && binding.isError ? (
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
