// The sign-in page, without a session, where local accounts are a way in (FR-A-01, FR-A-02). A container
// (frontend.md §2).
import { createFileRoute } from '@tanstack/react-router'
import { SignInScreen } from '../shell/sign-in.tsx'

export const Route = createFileRoute('/sign-in')({ component: () => <SignInScreen /> })
