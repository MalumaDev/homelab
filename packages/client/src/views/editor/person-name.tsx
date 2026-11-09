// A member, a group or a document as the `@` list shows it, a group or a document marked as one (FR-E-05,
// FR-F-13). A view.
import { mentionedGroup } from '@homelab/editor-schema/mention'
import { Trans } from '@lingui/react/macro'
import { FileText, Users } from 'lucide-react'
import type { Person } from './editor.tsx'

export const PersonName = ({ person }: { readonly person: Person }) =>
  person.document === true ? (
    <span className="inline-flex items-center gap-1.5">
      <FileText size={14} aria-hidden className="text-muted" />
      {person.label}
      <span className="text-[12px] text-muted">
        <Trans>document</Trans>
      </span>
    </span>
  ) : mentionedGroup(person.id) === undefined ? (
    person.label
  ) : (
    <span className="inline-flex items-center gap-1.5">
      <Users size={14} aria-hidden className="text-muted" />
      {person.label}
      <span className="text-[12px] text-muted">
        <Trans>group</Trans>
      </span>
    </span>
  )

// How the `@` lists draw each choice.
export const drawPerson = (person: Person) => ({
  key: person.id,
  label: <PersonName person={person} />,
})
