// A link to a document chosen by "@" (FR-F-13), drawn with the document's title and icon as they are now, and as
// "Restricted document" to a member who may not read it, never its title or icon (AC-F-13-2). What the document is
// now is drawn by the `Label` whoever holds the editor gives, through `LinkedContext`. A view.
import type { Icon } from '@homelab/contract/icons'
import { DocumentLink } from '@homelab/editor-schema/document-link'
import { Trans } from '@lingui/react/macro'
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import { Lock } from 'lucide-react'
import { createContext, use, type ReactNode } from 'react'
import { ItemIcon } from '../../ui/item-icon.tsx'
import { documentHref } from '../sharing-data.ts'

// The linked document as it is now, null when the member may not read it, nothing while it is asked.
export type Shown = { readonly title: string; readonly icon: Icon | null } | null | undefined

export const LinkLabel = ({ shown }: { readonly shown: Shown }) =>
  shown === null ? (
    <>
      <Lock size={14} aria-hidden className="self-center text-muted" />
      <Trans>Restricted document</Trans>
    </>
  ) : (
    <>
      <span className="self-center" aria-hidden>
        <ItemIcon icon={shown?.icon ?? null} folder={false} size={14} />
      </span>
      {shown?.title ?? <Trans>Loading…</Trans>}
    </>
  )

export interface LinkedDocuments {
  // A link's label: a `LinkLabel` for its document as it is now.
  readonly Label: (props: { readonly id: string }) => ReactNode
  readonly open: (id: string) => void
}

// Where no one gives the documents: each link a link, its label never known.
export const noLinks: LinkedDocuments = {
  Label: () => <LinkLabel shown={undefined} />,
  open: () => undefined,
}

export const LinkedContext = createContext<LinkedDocuments>(noLinks)

const Drawn = ({
  node,
}: {
  readonly node: { readonly attrs: Readonly<Record<string, unknown>> }
}) => {
  const { Label, open } = use(LinkedContext)
  const id = typeof node.attrs['id'] === 'string' ? node.attrs['id'] : ''
  return (
    // oxlint-disable-next-line lingui/no-unlocalized-strings -- an element's name, inline as the node
    <NodeViewWrapper as="span">
      <a
        href={documentHref(id)}
        className="inline-flex items-baseline gap-1 underline decoration-1 underline-offset-2"
        onClick={(event) => {
          // A new tab or window is the browser's own.
          if (event.ctrlKey || event.metaKey || event.shiftKey) return
          event.preventDefault()
          open(id)
        }}
      >
        <Label id={id} />
      </a>
    </NodeViewWrapper>
  )
}

export const ShownDocumentLink = DocumentLink.extend({
  addNodeView: () => ReactNodeViewRenderer(Drawn),
})
