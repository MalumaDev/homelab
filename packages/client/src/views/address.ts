import { emojiFile } from '@homelab/editor-schema/emoji'
import type { Drawing } from '@homelab/editor-schema/render'
import { i18n } from '@lingui/core'

// Where a member reads an attachment (FR-C-10); a share link's viewer and an export get their own (step 8 of
// S3a). Apart from the editor, so that a page showing a cover does not load it.
export const attachmentAddress = (id: string): string =>
  `/api/attachments/${encodeURIComponent(id)}`

// A file's size, in kilobytes or megabytes, in the member's language.
export const sizeText = (bytes: number): string => {
  const large = bytes >= 1_000_000
  return new Intl.NumberFormat(i18n.locale === '' ? undefined : i18n.locale, {
    style: 'unit',
    unit: large ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: 1,
  }).format(large ? bytes / 1_000_000 : bytes / 1000)
}

// A share link's own addresses for its document's attachments (decision-23 point 4, decision-24 point 2), one
// drawing per link, kept so the page is not drawn again for nothing.
const drawings = new Map<string, Drawing>()
export const shareDrawing = (token: string): Drawing => {
  const known = drawings.get(token)
  if (known !== undefined) return known
  const at = (id: string) =>
    `/api/public/shares/${encodeURIComponent(token)}/attachments/${encodeURIComponent(id)}`
  const made: Drawing = { image: at, file: at, emoji: emojiFile, size: sizeText }
  drawings.set(token, made)
  return made
}
