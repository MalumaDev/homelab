// One of the product's icons by its name, loaded when first shown (FR-B-20; decision-17: Lucide). Kept
// apart, and itself loaded lazily, so the list of Lucide's names stays out of the main bundle.
import { DynamicIcon, iconNames, type IconName } from 'lucide-react/dynamic.mjs'
import type { ReactElement } from 'react'

const known = new Set<string>(iconNames)
const isIconName = (name: string): name is IconName => known.has(name)

const SymbolIcon = ({
  name,
  size,
  fallback,
}: {
  readonly name: string
  readonly size: number
  readonly fallback: () => ReactElement
}) =>
  isIconName(name) ? (
    <DynamicIcon name={name} size={size} aria-hidden fallback={fallback} />
  ) : (
    fallback()
  )

export default SymbolIcon
