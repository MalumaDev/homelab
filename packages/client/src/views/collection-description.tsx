// A collection's description at the top of its page (FR-B-19): drawn from the editor's content as a share page
// draws a document, nothing when there is none; its administrators add or change it in the editor. A view.
import type { DocumentContent } from '@homelab/contract/document-content'
import { emojiFile } from '@homelab/editor-schema/emoji'
import type { Drawing } from '@homelab/editor-schema/render'
import { Trans } from '@lingui/react/macro'
import { Pencil } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Button } from 'react-aria-components'
import { Loading } from '../ui/feedback.tsx'
import { quiet } from '../ui/styles.ts'
import { attachmentAddress, sizeText } from './address.ts'
import { DrawnDocument } from './drawn-document.tsx'

const DescriptionEditor = lazy(async () =>
  import('./description-editor.tsx').then((module) => ({ default: module.DescriptionEditor })),
)

const drawing: Drawing = {
  image: attachmentAddress,
  file: attachmentAddress,
  emoji: emojiFile,
  size: sizeText,
}

export const CollectionDescription = ({
  content,
  onSave,
}: {
  readonly content: Readonly<DocumentContent> | null
  // For its administrators: the description changed, or taken away when empty.
  readonly onSave?: (content: Readonly<DocumentContent>) => void
}) => {
  const [editing, setEditing] = useState(false)
  if (editing && onSave !== undefined)
    return (
      <Suspense fallback={<Loading />}>
        <DescriptionEditor
          content={content}
          onCancel={() => {
            setEditing(false)
          }}
          onSave={(saved) => {
            setEditing(false)
            onSave(saved)
          }}
        />
      </Suspense>
    )
  if (content === null && onSave === undefined) return null
  return (
    <div className="grid gap-2">
      {content === null ? null : <DrawnDocument content={content} drawing={drawing} />}
      {onSave === undefined ? null : (
        <Button
          onPress={() => {
            setEditing(true)
          }}
          // Flush with the text above it, its pencil saying it writes (the live session of 2026-12-01).
          className={`${quiet} -ms-2 inline-flex items-center gap-1.5 justify-self-start`}
        >
          <Pencil size={14} aria-hidden />
          {content === null ? <Trans>Add a description</Trans> : <Trans>Edit description</Trans>}
        </Button>
      )}
    </div>
  )
}
