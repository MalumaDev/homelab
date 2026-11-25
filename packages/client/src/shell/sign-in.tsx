// The ways in, joined to the server (FR-A-01, FR-A-02, FR-A-05, FR-A-21 to FR-A-23): the sign-in page and the one
// shown once signed out, the first-start page, and the change of a temporary password. Containers
// (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { providerAddress, returnPath } from '../views/sign-in-data.ts'
import { FirstAdministrator, PasswordChange, SignIn } from '../views/sign-in.tsx'

const asked = (): string => returnPath(window.location.search, window.location.origin)

export const SignInScreen = ({ signedOut = false }: { readonly signedOut?: boolean }) => {
  const ways = useQuery({ queryKey: ['sign-in-ways'], queryFn: api.signInWays })
  const password = ways.data?.password === true
  const setup = useQuery({
    queryKey: ['setup-needed'],
    queryFn: api.setupNeeded,
    enabled: password,
  })
  const signIn = useMutation({
    mutationFn: api.passwordSignIn,
    onSuccess: () => {
      window.location.assign(asked())
    },
  })
  if (ways.isPending) return <Loading />
  if (ways.isError) return <ErrorNotice error={ways.error} />
  const provider = providerAddress(signedOut, asked())
  return (
    <SignIn
      signedOut={signedOut}
      {...(ways.data.provider ? { provider } : {})}
      password={password}
      setup={setup.data?.needed === true}
      onSignIn={(account) => {
        signIn.mutate(account)
      }}
      pending={signIn.isPending}
      {...(signIn.isError ? { error: signIn.error } : {})}
    />
  )
}

export const SetupScreen = () => {
  const needed = useQuery({ queryKey: ['setup-needed'], queryFn: api.setupNeeded })
  const make = useMutation({
    mutationFn: api.setUp,
    onSuccess: () => {
      window.location.assign('/')
    },
  })
  if (needed.isPending) return <Loading />
  // Without local accounts there is no first-start page: the same as one no longer needed.
  return (
    <FirstAdministrator
      needed={needed.data?.needed === true}
      onMake={(first) => {
        make.mutate(first)
      }}
      pending={make.isPending}
      {...(make.isError ? { error: make.error } : {})}
    />
  )
}

// After a temporary password, with the way out (`onSignOut`); else from the account menu.
export const PasswordChangeScreen = ({ onSignOut }: { readonly onSignOut?: () => void }) => {
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: api.changePassword,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  })
  return (
    <PasswordChange
      onChange={(given) => {
        change.mutate(given)
      }}
      {...(onSignOut === undefined ? {} : { onSignOut })}
      done={change.isSuccess}
      pending={change.isPending}
      {...(change.isError ? { error: change.error } : {})}
    />
  )
}
