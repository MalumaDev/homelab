// The page shown once signed out, without a session (FR-A-05, FR-G-19). A container (frontend.md §2).
import { createFileRoute } from '@tanstack/react-router'
import { SignedOut } from '../views/signed-out.tsx'

export const Route = createFileRoute('/signed-out')({ component: SignedOut })
