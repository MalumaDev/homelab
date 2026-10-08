// A document's or a collection's icon wherever it is listed or open (FR-B-20): the one chosen, in its hue
// or without colour, or by default a page, or a folder for what holds documents.
import type { Icon } from '@homelab/contract/icons'
import { FileText, Folder } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { hueStyle } from '../views/tags-data.ts'
import { EmojiImage } from './emoji-text.tsx'

const SymbolIcon = lazy(async () => import('./symbol-icon.tsx'))

interface ItemIconProps {
  readonly icon: Icon | null
  // What shows when none is chosen: a folder for a collection or a document with children.
  readonly folder: boolean
  readonly size?: number
}

export const ItemIcon = ({ icon, folder, size = 16 }: ItemIconProps) => {
  const fallback = () =>
    folder ? <Folder size={size} aria-hidden /> : <FileText size={size} aria-hidden />
  if (icon?.kind === 'emoji')
    return (
      <span className="grid shrink-0 place-items-center" style={{ fontSize: size }}>
        <EmojiImage emoji={icon.emoji} />
      </span>
    )
  if (icon === null)
    return <span className="grid shrink-0 place-items-center text-muted">{fallback()}</span>
  const glyph = (
    <Suspense fallback={fallback()}>
      <SymbolIcon name={icon.name} size={size} fallback={fallback} />
    </Suspense>
  )
  return icon.hue === null ? (
    <span className="grid shrink-0 place-items-center text-muted">{glyph}</span>
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-[calc(var(--radius)-3px)] p-0.5"
      style={hueStyle(icon.hue)}
    >
      {glyph}
    </span>
  )
}
