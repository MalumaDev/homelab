// A document's text, open in real time: the bar that says whether it is saved and who else is here, and the
// editor over it (FR-C-01 to FR-C-05, FR-C-12). A container (frontend.md §2).
import type { Me } from '@homelab/contract/identity'
import { api } from '../api/client.ts'
import { DocBar } from '../views/editor/docbar.tsx'
import { DocumentEditor, type Person } from '../views/editor/editor.tsx'
import { cursorColour, useCollab } from './collab.ts'

// Members found by name for a mention (FR-C-01); groups are not mentioned.
const findPeople = async (query: string): Promise<readonly Person[]> =>
  (await api.directory(query)).members.map((member) => ({ id: member.id, label: member.name }))

export const DocumentEditorContainer = ({
  documentId,
  me,
}: {
  readonly documentId: string
  readonly me: Me
}) => {
  const user = { name: me.name, color: cursorColour(me.id) }
  const collab = useCollab(documentId, user)
  return (
    <>
      <DocBar status={collab.status} others={collab.others} />
      <DocumentEditor
        document={collab.document}
        readOnly={collab.readOnly}
        findPeople={findPeople}
        {...(collab.provider === undefined
          ? {}
          : { collaboration: { provider: collab.provider, user } })}
      />
    </>
  )
}
