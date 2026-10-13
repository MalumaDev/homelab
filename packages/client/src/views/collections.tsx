// The member's collections (FR-B-01, FR-B-16): renders what it is given (frontend.md §2).
import type { Collection } from '@homelab/contract/content'
import { Trans } from '@lingui/react/macro'
import { Link } from 'react-aria-components'
import { EmojiText } from '../ui/emoji-text.tsx'
import { GitMark } from '../ui/git-mark.tsx'
import { gitStorage } from './kinds.ts'

export const Collections = ({ collections }: { readonly collections: readonly Collection[] }) =>
  collections.length === 0 ? (
    <p>
      <Trans>You have no collections yet.</Trans>
    </p>
  ) : (
    <ul>
      {collections.map((collection) => (
        <li key={collection.id}>
          <Link href={`/collections/${encodeURIComponent(collection.id)}`}>
            <EmojiText text={collection.name} />
          </Link>{' '}
          <span>
            {collection.kind === 'personal' ? <Trans>Personal</Trans> : <Trans>Shared</Trans>}
          </span>{' '}
          {collection.storage === gitStorage ? <GitMark /> : null}
        </li>
      ))}
    </ul>
  )
