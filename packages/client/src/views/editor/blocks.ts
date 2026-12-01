// The blocks the "/" menu offers (FR-C-01), each with what it does to the text: values, not words of the
// interface (their names are in the view, translated).
import type { Editor, Range } from '@tiptap/core'
import { NodeSelection } from '@tiptap/pm/state'

export const blockIds = [
  'text',
  'heading1',
  'heading2',
  'heading3',
  'bulletList',
  'orderedList',
  'taskList',
  'table',
  'codeBlock',
  'quote',
  'callout',
  'divider',
  'footnote',
] as const
export type BlockId = (typeof blockIds)[number]

// Where files may be attached, "/" also offers an image or a file (FR-C-10), chosen in the browser's own
// file chooser.
export const fileIds = ['image', 'file'] as const
export type MenuId = BlockId | (typeof fileIds)[number]
export const isFileId = (id: MenuId): id is (typeof fileIds)[number] =>
  fileIds.some((each) => each === id)
export const acceptFor = (id: (typeof fileIds)[number]): string => (id === 'image' ? 'image/*' : '')
export const chooseFiles = (accept: string, chosen: (files: readonly File[]) => void): void => {
  const input = document.createElement('input')
  input.type = 'file'
  input.multiple = true
  input.accept = accept
  input.addEventListener('change', () => {
    chosen(Array.from(input.files ?? []))
  })
  input.click()
}

// The image selected, if one is: its attachment and its description, null until given, empty if decorative.
export const selectedImage = (
  editor: Editor,
): { readonly id: string; readonly alt: string | null } | undefined => {
  const { selection } = editor.state
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'image')
    return undefined
  const id: unknown = selection.node.attrs['attachmentId']
  const alt: unknown = selection.node.attrs['alt']
  return { id: typeof id === 'string' ? id : '', alt: typeof alt === 'string' ? alt : null }
}

// Its description set, the image kept selected.
export const describeImage = (editor: Editor, alt: string | null): void => {
  const at = editor.state.selection.from
  editor.chain().updateAttributes('image', { alt }).setNodeSelection(at).run()
}

// The next footnote's label: one more than the last.
const nextLabel = (editor: Editor): string => {
  let most = 0
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'footnote') most = Math.max(most, Number(node.attrs['label']) || 0)
  })
  return String(most + 1)
}

export const applyBlock = (editor: Editor, range: Range, id: BlockId): void => {
  const chain = editor.chain().focus().deleteRange(range)
  const done: Readonly<Record<BlockId, () => boolean>> = {
    text: () => chain.setParagraph().run(),
    heading1: () => chain.setHeading({ level: 1 }).run(),
    heading2: () => chain.setHeading({ level: 2 }).run(),
    heading3: () => chain.setHeading({ level: 3 }).run(),
    bulletList: () => chain.toggleBulletList().run(),
    orderedList: () => chain.toggleOrderedList().run(),
    taskList: () => chain.toggleTaskList().run(),
    table: () => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    codeBlock: () => chain.toggleCodeBlock().run(),
    quote: () => chain.toggleBlockquote().run(),
    callout: () => chain.wrapIn('callout', { kind: 'note' }).run(),
    divider: () => chain.setHorizontalRule().run(),
    // The reference here, its note at the end of the document, to be written there.
    footnote: () => {
      const label = nextLabel(editor)
      return chain
        .insertContent({ type: 'footnoteReference', attrs: { label } })
        .command(({ tr, state }) => {
          const { footnote, paragraph } = state.schema.nodes
          if (footnote === undefined || paragraph === undefined) return false
          // The end as it is now, after the reference went in.
          tr.insert(tr.doc.content.size, footnote.create({ label }, paragraph.create()))
          return true
        })
        .run()
    },
  }
  done[id]()
}

// The colours text may take: the hues' ink, which keeps its contrast in both themes (tokens.css).
export const textColours = ['red', 'orange', 'green', 'blue', 'purple'] as const
export type TextColour = (typeof textColours)[number]
export const colourValue = (colour: TextColour): string => `var(--hue-${colour}-ink)`

// What the floating bar's More menu does (FR-C-01), each by its identifier; the names are in the view.
export const formatIds = [
  'colour-red',
  'colour-orange',
  'colour-green',
  'colour-blue',
  'colour-purple',
  'colour-none',
  'superscript',
  'subscript',
  'left',
  'center',
  'right',
  'justify',
  'indent',
  'outdent',
] as const
export type FormatId = (typeof formatIds)[number]

// What the document's profile holds (FR-C-01): a git collection's has no underline, highlight, colour,
// superscript, subscript, alignment or indent, as markdown writes none of them.
export const offersMark = (editor: Editor, id: MarkId): boolean => id in editor.schema.marks
const extensionOf = (id: FormatId): string =>
  id.startsWith('colour-')
    ? 'color'
    : id === 'superscript' || id === 'subscript'
      ? id
      : id === 'indent' || id === 'outdent'
        ? 'indent'
        : 'textAlign'
export const offersFormat = (editor: Editor, id: FormatId): boolean =>
  editor.extensionManager.extensions.some((extension) => extension.name === extensionOf(id))

export const applyFormat = (editor: Editor, id: FormatId): void => {
  const chain = editor.chain().focus()
  const colour = /^colour-(?<name>.+)$/.exec(id)?.groups?.['name']
  const named = textColours.find((each) => each === colour)
  if (named !== undefined) {
    chain.setColor(colourValue(named)).run()
    return
  }
  const done: Readonly<Record<string, () => boolean>> = {
    'colour-none': () => chain.unsetColor().run(),
    superscript: () => chain.toggleSuperscript().run(),
    subscript: () => chain.toggleSubscript().run(),
    left: () => chain.setTextAlign('left').run(),
    center: () => chain.setTextAlign('center').run(),
    right: () => chain.setTextAlign('right').run(),
    justify: () => chain.setTextAlign('justify').run(),
    indent: () => chain.indent().run(),
    outdent: () => chain.outdent().run(),
  }
  done[id]?.()
}

// The marks the floating bar toggles (FR-C-01), each by its name in the schema.
export const markIds = ['bold', 'italic', 'underline', 'strike', 'code', 'highlight'] as const
export type MarkId = (typeof markIds)[number]

// The floating bar's buttons, the first of which Alt+F10 goes to from a selection.
export const floatingButtons = '[data-floating] button'

// Each mark's keys, as Tiptap binds them: said in the button's tip, so that the bar teaches them (the critique of
// 2026-12-01). React Aria's button passes no `aria-keyshortcuts` on.
export const markKeys: Readonly<Record<MarkId, string>> = {
  bold: 'Ctrl+B',
  italic: 'Ctrl+I',
  underline: 'Ctrl+U',
  strike: 'Ctrl+Shift+S',
  code: 'Ctrl+E',
  highlight: 'Ctrl+Shift+H',
}

export const toggleMark = (editor: Editor, id: MarkId): void => {
  editor.chain().focus().toggleMark(id).run()
}

// The editor's own element, named and described for assistive technology.
export const editorAttributes = (label: string, readOnly: boolean): Record<string, string> => ({
  role: 'textbox',
  'aria-multiline': 'true',
  'aria-label': label,
  'aria-readonly': String(readOnly),
  class: 'document-body min-h-48 outline-none',
})

// The link on the words selected (FR-C-01): its address, and setting or removing it.
export const linkAddress = (editor: Editor): string => {
  const href: unknown = editor.getAttributes('link')['href']
  return typeof href === 'string' ? href : ''
}
export const isLink = (editor: Editor): boolean => editor.isActive('link')
export const setLinkTo = (editor: Editor, href: string): void => {
  const chain = editor.chain().focus().extendMarkRange('link')
  if (href.trim() === '') chain.unsetLink().run()
  else chain.setLink({ href: href.trim() }).run()
}

// A member mentioned, or a document linked (FR-F-13), where "@" was typed, a space after (FR-C-01).
export const insertMention = (
  editor: Editor,
  range: Range,
  person: { readonly id: string; readonly label: string; readonly document?: true },
): void => {
  editor
    .chain()
    .focus()
    .insertContentAt(range, [
      person.document === true
        ? { type: 'documentLink', attrs: { id: person.id } }
        : { type: 'mention', attrs: { id: person.id, label: person.label } },
      { type: 'text', text: ' ' },
    ])
    .run()
}

// The two menus the editor's keys open, by their character.
export const blockMenu = { name: 'blockMenu', char: '/' } as const
export const mentionMenu = { name: 'mentionMenu', char: '@' } as const

// The list's active option announced from the text that keeps the focus (WAI-ARIA combobox pattern).
export const announce = (owner: HTMLElement, listId: string, list: HTMLElement | null): void => {
  owner.setAttribute('aria-controls', listId)
  const option = list?.querySelector('[role="option"][aria-selected="true"]')
  if (option === null || option === undefined) owner.removeAttribute('aria-activedescendant')
  else owner.setAttribute('aria-activedescendant', option.id)
}
export const unannounce = (owner: HTMLElement): void => {
  owner.removeAttribute('aria-controls')
  owner.removeAttribute('aria-activedescendant')
}
