// The history's words and drawing, apart from its view (frontend.md §2).
import type { BlockChange } from '@homelab/editor-schema/diff'

// A version's time in the interface's language, not the browser's (the critique of 2026-12-01).
export const versionTime = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

// How a block of the difference is drawn: as it is in the document, a heading as a heading, an item with its
// bullet, code in the code face, a quote behind its rule (the critique of 2026-12-01).
export const drawn = (block: BlockChange): string =>
  block.kind === undefined
    ? ''
    : block.kind.type === 'heading'
      ? block.kind.level <= 2
        ? 'text-[1.125rem] font-semibold'
        : 'font-semibold'
      : block.kind.type === 'item'
        ? "relative ps-5 before:absolute before:start-1.5 before:content-['•'] before:text-muted"
        : block.kind.type === 'code'
          ? 'rounded-control bg-sunken px-2 py-1 font-mono text-[14px] whitespace-pre-wrap'
          : 'border-s-2 border-line ps-3 text-muted'
