// Class lists shared by several views, as in the agreed prototype (decision-17).
export const control =
  'min-h-(--control-h) rounded-control border border-control bg-raised px-2 text-[14px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent'
export const primary =
  'rounded-control bg-accent px-3 py-(--pad-y) text-[14px] font-semibold text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-sunken disabled:text-muted'
export const secondary =
  'rounded-control border border-control px-3 py-(--pad-y) text-[14px] font-semibold text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent'
export const action =
  'inline-flex items-center gap-1.5 rounded-control border border-control px-3 py-(--pad-y) text-[14px] font-semibold text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent'
export const danger =
  'rounded-control bg-danger px-3 py-(--pad-y) text-[14px] font-semibold text-on-danger outline-none focus-visible:ring-2 focus-visible:ring-accent'
export const iconButton =
  'grid size-8 shrink-0 place-items-center rounded-control text-muted outline-none hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'
// A small, quiet control beside content, such as a tag list's edit pencil (DESIGN.md, the Edit On Purpose Rule).
export const quiet =
  'inline-flex min-h-6 items-center gap-1 rounded-full px-1.5 text-[12px] text-muted outline-none hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'
// The picker's choices and tabs (FR-B-20), as in the agreed prototype. A choice's drawing ignores the
// pointer: it is swapped in when it loads, and a press begun on what it replaced would be lost.
export const choice =
  '*:pointer-events-none grid size-9 place-items-center rounded-control text-ink outline-none hover:bg-sunken aria-pressed:bg-selection focus-visible:ring-2 focus-visible:ring-accent'
export const tab =
  'min-h-7 flex-1 cursor-default rounded-[calc(var(--radius)-2px)] px-1.5 text-center text-[13px] text-ink outline-none data-selected:bg-selection data-selected:font-semibold data-focus-visible:ring-2 data-focus-visible:ring-accent'
export const swatch =
  'size-7 rounded-full border border-control outline-none ring-offset-2 ring-offset-raised aria-pressed:ring-2 aria-pressed:ring-ink focus-visible:ring-2 focus-visible:ring-accent'
export const group = 'm-0 min-w-0 border-0 p-0'
// The picker's results: six rows of choices, scrolled past that.
export const results = 'h-[14.75rem] overflow-y-auto p-0.5'
// The editor's floating bar, its menu and the lists "/" and "@" open (FR-C-01).
export const barButton =
  'relative grid size-8 place-items-center rounded-control text-ink outline-none hover:bg-sunken aria-pressed:bg-selection focus-visible:ring-2 focus-visible:ring-accent'
export const floating =
  'fixed z-40 flex items-center gap-0.5 rounded-panel border border-line bg-raised p-1 shadow-raise print:hidden'
export const menuItem =
  'flex min-h-(--control-h) cursor-default items-center rounded-control px-2 text-ink outline-none data-focused:bg-sunken'
export const suggestionBox =
  'fixed z-50 grid max-h-64 w-56 overflow-y-auto rounded-panel border border-line bg-raised p-1 text-[14px] text-ink shadow-raise outline-none'
export const suggestionItem =
  'flex min-h-(--control-h) cursor-default items-center gap-2 rounded-control px-2 outline-none data-selected:bg-sunken'

// A comment's or a reply's field (FR-E-01, FR-E-02).
export const textArea = `${control} min-h-9 w-full resize-y py-1.5`

// A table's header cell and cell, as the prototype's administration tables (admin.css).
export const tableHead =
  'border-b border-line bg-sunken px-3 py-2.5 text-start text-[12px] font-semibold uppercase tracking-wide text-muted'
export const tableCell = 'border-b border-line px-3 py-2.5 align-middle'

// Text that says less than its neighbours: a value no longer there.
export const mutedText = 'text-muted'
// A panel of its own within a page, as the prototype's cards.
export const panelCard = 'grid content-start gap-3 rounded-panel border border-line bg-raised p-4'
// The command palette's choices, their groups' headings and the keys it names (FR-F-08).
export const paletteOption =
  'flex min-h-9 cursor-default items-center gap-2.5 rounded-control px-2 text-[14px] text-ink outline-none data-focused:bg-selection'
export const paletteGroup =
  'px-2 pt-2 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase'
export const keyCap = 'rounded-[4px] border border-line px-1 font-mono text-[11px]'

// The document's rail (comments, outline): a sheet from the bottom on a phone, a column beside the text on a wide screen.
export const railPanel =
  'fixed inset-x-0 bottom-0 z-25 flex max-h-[70vh] flex-col rounded-t-panel border-t border-line bg-raised shadow-dialog print:hidden lg:sticky lg:top-[30px] lg:inset-x-auto lg:bottom-auto lg:z-auto lg:max-h-[calc(100vh-160px)] lg:self-start lg:rounded-none lg:border-t-0 lg:border-s lg:shadow-none'
export const railHead = 'flex items-center justify-between border-b border-line px-3 py-2.5'
// A heading in the outline; one below the shallowest is quieter.
export const outlineHeading = (deeper: boolean): string =>
  `block w-full truncate rounded-control py-1 pe-2 text-start text-[14px] outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent aria-[current]:bg-selection aria-[current]:font-semibold ${deeper ? 'text-muted' : 'text-ink'}`
// A choice of a few, side by side, as the account menu's theme and layout.
export const segments = 'flex rounded-control border border-control p-0.5'
export const segment =
  'min-h-7 flex-1 rounded-[calc(var(--radius)-2px)] px-1.5 text-[13px] text-ink data-selected:bg-selection data-selected:font-semibold'
// An actions menu's row of icon and words, and the line between its groups.
export const actionItem =
  'flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken'
export const menuDivider = 'my-1 h-px bg-line'
// A toggle drawn as an icon, beside a document's title: pressed, its drawing filled in the accent colour.
export const iconToggle = `${iconButton} data-[selected]:text-accent data-[selected]:[&>svg]:fill-current`
// The floating bar on a phone: docked at the bottom between the gutters, scrolled sideways when its buttons are more
// than the width, so that none is cut off (NFR-050; the critique of 2026-12-01).
export const dockedOnPhone =
  'max-sm:left-2! max-sm:right-2! max-sm:top-auto! max-sm:bottom-2 max-sm:overflow-x-auto'
