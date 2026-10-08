// Changing a document's or a collection's icon, and whether emoji are offered (FR-B-20). A container hook.
import type { Icon } from '@homelab/contract/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client.ts'

export const settingsKey = ['settings'] as const

// Asked only once someone is signed in.
export const useEmojiOn = (signedIn = true): boolean =>
  useQuery({ queryKey: settingsKey, queryFn: api.settings, enabled: signedIn }).data?.emoji ?? false

// The icon shows in the tree, the lists and the page: everything shown is read again.
export const useIconChoice = (set: (icon: Icon | null) => Promise<undefined>) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: set,
    onSuccess: async () => queryClient.invalidateQueries(),
  })
}
