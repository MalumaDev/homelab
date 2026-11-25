// The first-start page, without a session, making the first administrator (FR-A-23). A container
// (frontend.md §2).
import { createFileRoute } from '@tanstack/react-router'
import { SetupScreen } from '../shell/sign-in.tsx'

export const Route = createFileRoute('/setup')({ component: SetupScreen })
