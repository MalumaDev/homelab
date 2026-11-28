// The member's tokens for agents, made, listed and revoked (FR-G-10). A container (frontend.md §2).
import type { NewToken } from '@homelab/contract/tokens'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useLocal } from '../shell/capabilities.ts'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Tokens } from '../views/tokens.tsx'
import { tokensKey } from '../views/tokens-data.ts'

const TokensRoute = () => {
  const queryClient = useQueryClient()
  const tokens = useQuery({ queryKey: tokensKey, queryFn: api.tokens })
  const local = useLocal()
  const changed = async () => queryClient.invalidateQueries({ queryKey: tokensKey })
  const make = useMutation({
    mutationFn: async (token: NewToken) => api.makeToken(token),
    onSuccess: changed,
  })
  const revoke = useMutation({
    mutationFn: async (id: string) => api.revokeToken(id),
    onSuccess: changed,
  })
  if (tokens.isPending) return <Loading />
  if (tokens.isError) return <ErrorNotice error={tokens.error} />
  const failed = [make, revoke].find((each) => each.isError)?.error
  return (
    <>
      <Tokens
        tokens={tokens.data.tokens}
        made={make.data}
        address={window.location.origin}
        local={local}
        onMake={(token) => {
          make.mutate(token)
        }}
        onRevoke={(id) => {
          revoke.mutate(id)
        }}
        onDismiss={() => {
          make.reset()
        }}
      />
      {failed == null ? null : <ErrorNotice error={failed} />}
    </>
  )
}

export const Route = createFileRoute('/tokens')({ component: TokensRoute })
