// The About page (decision-20 point 5). A container (frontend.md §2).
import { createFileRoute } from '@tanstack/react-router'
import { About } from '../views/about.tsx'

export const Route = createFileRoute('/about')({ component: About })
