// Attachments in the editor (FR-C-10, decision-22): the image and file nodes drawn with the member's addresses,
// and files uploaded where they are pasted, dropped or chosen. While a file goes up, its place is held by a
// widget only this browser draws, never a node others would see (ProseMirror's upload example, as Outline
// does); once it is up, the node takes its place, and an image is selected so that its description is asked.
import type { Attachment } from '@homelab/contract/attachments'
import { AttachedFile, AttachedImage } from '@homelab/editor-schema/attachments'
import { i18n } from '@lingui/core'
import { Extension, type Editor } from '@tiptap/core'
import { NodeSelection, Plugin, PluginKey, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { attachmentAddress } from '../address.ts'

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

export const ShownImage = AttachedImage.extend({
  renderHTML({ node }) {
    const id = textOf(node.attrs['attachmentId'])
    return [
      'img',
      {
        src: attachmentAddress(id),
        alt: textOf(node.attrs['alt']),
        'data-attachment-id': id,
        class: 'attached-image',
      },
    ]
  },
})

// A file's size, in kilobytes or megabytes, in the member's language.
export const sizeText = (bytes: number): string => {
  const large = bytes >= 1_000_000
  return new Intl.NumberFormat(i18n.locale === '' ? undefined : i18n.locale, {
    style: 'unit',
    unit: large ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: 1,
  }).format(large ? bytes / 1_000_000 : bytes / 1000)
}

export const ShownFile = AttachedFile.extend({
  renderHTML({ node }) {
    const id = textOf(node.attrs['attachmentId'])
    const name = textOf(node.attrs['name'])
    const size: unknown = node.attrs['size']
    return [
      'div',
      { 'data-type': 'attachment', 'data-attachment-id': id, class: 'attached-file' },
      ['a', { href: attachmentAddress(id), download: name }, name],
      ['span', { class: 'attached-size' }, sizeText(typeof size === 'number' ? size : 0)],
    ]
  },
})

export interface Uploading {
  readonly upload: (file: File, onProgress: (share: number) => void) => Promise<Attachment>
  // What the place held for a file says while it goes up.
  readonly progressText: (name: string, percent: number) => string
  readonly onFailed: (file: File, error: unknown) => void
}

interface Change {
  readonly add?: { readonly token: object; readonly at: number; readonly element: HTMLElement }
  readonly remove?: object
}

const held = new PluginKey<DecorationSet>('uploads')
// Each transaction's change to the places held, beside it rather than in its untyped metadata.
const changes = new WeakMap<Transaction, Change>()
const dispatchChange = (editor: Editor, change: Change) => {
  const tr = editor.state.tr
  changes.set(tr, change)
  editor.view.dispatch(tr)
}

const placeOf = (editor: Editor, token: object): number | undefined =>
  held
    .getState(editor.state)
    ?.find(undefined, undefined, (spec: { readonly token?: object }) => spec.token === token)
    .at(0)?.from

const nodeFor = (attachment: Readonly<Attachment>) =>
  attachment.kind === 'image'
    ? { type: 'image', attrs: { attachmentId: attachment.id, alt: null } }
    : {
        type: 'attachment',
        attrs: { attachmentId: attachment.id, name: attachment.name, size: attachment.size },
      }

// Each file up from the given place, each held there until it is in.
export const uploadFiles = (
  editor: Editor,
  uploading: Uploading,
  files: readonly File[],
  at: number,
): void => {
  for (const file of files) {
    const token = {}
    const element = document.createElement('span')
    element.className = 'upload-placeholder'
    element.setAttribute('role', 'progressbar')
    element.setAttribute('aria-label', file.name)
    element.setAttribute('aria-valuemin', '0')
    element.setAttribute('aria-valuemax', '100')
    const show = (percent: number) => {
      element.setAttribute('aria-valuenow', String(percent))
      element.textContent = uploading.progressText(file.name, percent)
    }
    show(0)
    dispatchChange(editor, { add: { token, at, element } })
    const release = () => {
      const place = placeOf(editor, token)
      dispatchChange(editor, { remove: token })
      return place
    }
    uploading
      .upload(file, (share) => {
        show(Math.round(share * 100))
      })
      .then(
        (attachment) => {
          const place = release()
          // Its place deleted while it went up: the file stays unused, and is swept a day later.
          if (place === undefined) return
          editor.chain().insertContentAt(place, nodeFor(attachment)).run()
          if (attachment.kind !== 'image') return
          editor.state.doc.descendants((node, position) => {
            if (node.attrs['attachmentId'] !== attachment.id) return true
            editor.view.dispatch(
              editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, position)),
            )
            editor.view.focus()
            return false
          })
        },
        (error: unknown) => {
          release()
          uploading.onFailed(file, error)
        },
      )
  }
}

// Files pasted or dropped into the text go up where they land.
export const uploads = (uploading: Uploading) =>
  Extension.create({
    name: 'uploads',
    addProseMirrorPlugins() {
      const { editor } = this
      return [
        new Plugin<DecorationSet>({
          key: held,
          state: {
            init: () => DecorationSet.empty,
            apply: (tr, set) => {
              const change = changes.get(tr)
              let next = set.map(tr.mapping, tr.doc)
              if (change?.add !== undefined) {
                const { token, at, element } = change.add
                next = next.add(tr.doc, [Decoration.widget(at, element, { token })])
              }
              if (change?.remove !== undefined) {
                const token = change.remove
                next = next.remove(
                  next.find(
                    undefined,
                    undefined,
                    (spec: { readonly token?: object }) => spec.token === token,
                  ),
                )
              }
              return next
            },
          },
          props: {
            decorations: (state) => held.getState(state),
            handlePaste: (_view, event) => {
              const files = Array.from(event.clipboardData?.files ?? [])
              if (files.length === 0) return false
              uploadFiles(editor, uploading, files, editor.state.selection.from)
              return true
            },
            handleDrop: (view, event, _slice, moved) => {
              const files = Array.from(event.dataTransfer?.files ?? [])
              if (moved || files.length === 0) return false
              event.preventDefault()
              const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
              uploadFiles(editor, uploading, files, at ?? view.state.selection.from)
              return true
            },
          },
        }),
      ]
    },
  })
