// A document's text, open in real time: the bar that says whether it is saved and who else is here, and the
// editor over it (FR-C-01 to FR-C-05, FR-C-12), where files are attached and an image made the cover (FR-C-10).
// A container (frontend.md §2).
import type { Me } from '@homelab/contract/identity'
import type { Profile } from '@homelab/editor-schema/profiles'
import { useLingui } from '@lingui/react/macro'
import { useMemo, useState } from 'react'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { DocBar } from '../views/editor/docbar.tsx'
import { sizeText } from '../views/address.ts'
import type { Uploading } from '../views/editor/attachments.ts'
import { DocumentEditor, type Person } from '../views/editor/editor.tsx'
import { cursorColour, useCollab } from './collab.ts'

// Members found by name for a mention (FR-C-01); groups are not mentioned.
const findPeople = async (query: string): Promise<readonly Person[]> =>
  (await api.directory(query)).members.map((member) => ({ id: member.id, label: member.name }))

export const DocumentEditorContainer = ({
  documentId,
  me,
  onCover,
  profile,
}: {
  readonly documentId: string
  readonly me: Me
  // A git collection's documents offer what markdown writes (FR-C-01).
  readonly profile: Profile
  readonly onCover?: (attachmentId: string) => void
}) => {
  const { t } = useLingui()
  // Kept the same between renders: the editor is made again whenever its extensions change, and these are
  // among their inputs.
  const user = useMemo(() => ({ name: me.name, color: cursorColour(me.id) }), [me.name, me.id])
  const collab = useCollab(documentId, user)
  const collaboration = useMemo(
    () => (collab.provider === undefined ? undefined : { provider: collab.provider, user }),
    [collab.provider, user],
  )
  const [failed, setFailed] = useState<string>()
  const uploading = useMemo<Uploading>(
    () => ({
      upload: async (file, onProgress) => {
        setFailed(undefined)
        return api.uploadAttachment(documentId, file, onProgress)
      },
      progressText: (name, percent) => t`Uploading ${name}: ${percent}%`,
      onFailed: (file, error) => {
        const name = file.name
        const limit =
          error instanceof ApiError && error.code === 'attachment_too_large'
            ? error.violations[0]?.limit
            : undefined
        const most = limit === undefined ? '' : sizeText(limit)
        setFailed(
          limit === undefined
            ? t`${name} could not be attached.`
            : t`${name} is larger than ${most}, the most a file may be.`,
        )
      },
    }),
    [documentId, t],
  )
  return (
    <>
      <DocBar status={collab.status} others={collab.others} />
      {failed === undefined ? null : (
        <div role="alert" className="print:hidden">
          {failed}
        </div>
      )}
      <DocumentEditor
        document={collab.document}
        readOnly={collab.readOnly}
        findPeople={findPeople}
        uploading={uploading}
        profile={profile}
        {...(onCover === undefined ? {} : { onCover })}
        {...(collaboration === undefined ? {} : { collaboration })}
      />
    </>
  )
}
