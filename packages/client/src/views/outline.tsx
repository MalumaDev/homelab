// A document's outline in its rail, the heading being read marked, and its previous and next sibling under it,
// as the prototype shows them (FR-F-07). A view.
import { Trans, useLingui } from '@lingui/react/macro'
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button, Link } from 'react-aria-components'
import { iconButton, outlineHeading, railHead, railPanel } from '../ui/styles.ts'
import { keepInSight, readingMark, type Heading } from './editor/outline.ts'
import { documentHref } from './sharing-data.ts'

interface OutlineRailProps {
  readonly headings: readonly Heading[]
  // The index of the heading being read (AC-F-07-2).
  readonly reading?: number | undefined
  readonly onGo: (at: number) => void
  readonly onClose: () => void
}

export const OutlineRail = ({ headings, reading, onGo, onClose }: OutlineRailProps) => {
  const { t } = useLingui()
  const list = useRef<HTMLUListElement>(null)
  // The heading being read kept in sight in a long outline.
  useEffect(() => {
    if (reading !== undefined) keepInSight(list.current?.children[reading])
  }, [reading])
  // Headings below the shallowest one are drawn in, one step for each level.
  const top = Math.min(...headings.map((heading) => heading.level))
  return (
    <aside aria-labelledby="outline-title" className={railPanel}>
      <div className={railHead}>
        <h2 id="outline-title" className="m-0 text-[14px] font-semibold">
          <Trans>Outline</Trans>
        </h2>
        <Button aria-label={t`Close panel`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      {headings.length === 0 ? (
        <p className="m-0 p-3 text-[14px] text-muted">
          <Trans>Headings in the text appear here.</Trans>
        </p>
      ) : (
        <ul ref={list} className="m-0 grid list-none content-start gap-0.5 overflow-y-auto p-1">
          {headings.map((heading, index) => (
            <li key={heading.at}>
              <Button
                onPress={() => {
                  onGo(heading.at)
                }}
                {...(index === reading ? readingMark : {})}
                style={{ paddingInlineStart: 8 + (heading.level - top) * 14 }}
                className={outlineHeading(heading.level > top)}
              >
                {heading.text}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}

interface Sibling {
  readonly id: string
  readonly title: string
}

const SiblingLink = ({ sibling, next }: { readonly sibling: Sibling; readonly next: boolean }) => (
  <Link
    href={documentHref(sibling.id)}
    className={`group relative grid max-w-[min(42%,24rem)] min-w-0 no-underline outline-none focus-visible:ring-2 focus-visible:ring-accent ${next ? 'ms-auto text-end' : ''}`}
  >
    <small className="text-muted">{next ? <Trans>Next</Trans> : <Trans>Previous</Trans>}</small>
    <span className="truncate text-accent">{sibling.title}</span>
    {/* The whole title, when cut, on pointing or focus; the link's name already holds it. */}
    <span
      aria-hidden
      className={`absolute bottom-[calc(100%+6px)] z-3 hidden w-max max-w-[min(32rem,80vw)] rounded-control border border-line bg-raised px-2.5 py-2 text-[14px] text-ink shadow-raise group-hover:block group-focus-visible:block ${next ? 'end-0' : 'start-0'}`}
    >
      {sibling.title}
    </span>
  </Link>
)

export const PreviousNext = ({
  previous,
  next,
}: {
  readonly previous?: Sibling | undefined
  readonly next?: Sibling | undefined
}) => {
  const { t } = useLingui()
  if (previous === undefined && next === undefined) return null
  return (
    <nav
      aria-label={t`Previous and next`}
      className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line pt-3 text-[14px] print:hidden"
    >
      {previous === undefined ? null : <SiblingLink sibling={previous} next={false} />}
      {next === undefined ? null : <SiblingLink sibling={next} next />}
    </nav>
  )
}
