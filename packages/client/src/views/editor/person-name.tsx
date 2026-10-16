// A member or a group as the `@` list shows it, a group marked as one (FR-E-05). A view.
import { mentionedGroup } from '@homelab/editor-schema/mention'
import { Trans } from '@lingui/react/macro'
import { Users } from 'lucide-react'
import type { Person } from './editor.tsx'

export const PersonName = ({ person }: { readonly person: Person }) =>
  mentionedGroup(person.id) === undefined ? (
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
