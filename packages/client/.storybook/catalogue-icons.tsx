// For the published review catalogue only: Lucide's dynamic module reduced to the icons the stories use, so
// the catalogue stays within what one publish holds (about 500 files) instead of one file per Lucide icon.
// The product and the component tests use the real module.
import { BookOpen, Rocket, type LucideProps } from 'lucide-react'
import type { ReactElement } from 'react'

const icons = { rocket: Rocket, 'book-open': BookOpen } as const

export type IconName = keyof typeof icons
export const iconNames: readonly IconName[] = ['rocket', 'book-open']

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Lucide's props are React's mutable SVG attributes
export const DynamicIcon = ({
  name,
  fallback: _fallback,
  ...props
}: LucideProps & { readonly name: IconName; readonly fallback?: () => ReactElement }) => {
  const Drawn = icons[name]
  return <Drawn {...props} />
}
