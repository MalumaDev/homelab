// A collection's description in the editor (FR-B-19): the document's editor on a document of this browser
// alone, no real time, saved whole. Loaded only when an administrator edits, so the collection's page does not
// carry the editor. A view.
import type { DocumentContent } from '@homelab/contract/document-content'
import { fullProfile } from '@homelab/editor-schema/profiles'
import { fromYDoc, toYDoc } from '@homelab/editor-schema/state'
import { Trans, useLingui } from '@lingui/react/macro'
import { useState } from 'react'
import { Button } from 'react-aria-components'
import { primary, secondary } from '../ui/styles.ts'
import { DocumentEditor } from './editor/editor.tsx'

const empty = { type: 'doc', content: [{ type: 'paragraph' }] }

// No one to mention in a description.
const nobody = async () => Promise.resolve([])

export const DescriptionEditor = ({
  content,
  onSave,
  onCancel,
}: {
  readonly content: Readonly<DocumentContent> | null
  readonly onSave: (content: Readonly<DocumentContent>) => void
  readonly onCancel: () => void
}) => {
  const { t } = useLingui()
  const [document] = useState(() => toYDoc(content ?? empty, fullProfile))
  return (
    <div className="grid gap-2 rounded-panel border border-line p-3">
      <DocumentEditor
        document={document}
        readOnly={false}
        findPeople={nobody}
        label={t`Description`}
      />
      <div className="flex justify-end gap-2">
        <Button onPress={onCancel} className={secondary}>
          <Trans>Cancel</Trans>
        </Button>
        <Button
          onPress={() => {
            const saved = fromYDoc(document, fullProfile)
            onSave({ ...saved, type: saved.type ?? 'doc' })
          }}
          className={primary}
        >
          <Trans>Save description</Trans>
        </Button>
      </div>
    </div>
  )
}
