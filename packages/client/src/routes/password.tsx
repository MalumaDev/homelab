// A local account's member changes their own password (FR-A-22). A container (frontend.md §2).
import { createFileRoute } from '@tanstack/react-router'
import { PasswordChangeScreen } from '../shell/sign-in.tsx'

export const Route = createFileRoute('/password')({ component: () => <PasswordChangeScreen /> })
