// The document's editor (FR-C-01 to FR-C-04, FR-C-15): the shared extension set (decision-21) over the
// document's Yjs state, the floating bar on a selection, "/" for blocks and "@" for people and documents, other people's
// cursors, emoji drawn by Twemoji. A reader reads it with nothing to change. A view: it is given the Yjs
// document, and the connection when there is one.
import { extensionsFor, fullProfile, type Profile } from '@homelab/editor-schema/profiles'
import type { HocuspocusProvider } from '@hocuspocus/provider'
import { Collaboration } from '@tiptap/extension-collaboration'
import { CollaborationCaret } from '@tiptap/extension-collaboration-caret'
import { TextSelection } from '@tiptap/pm/state'
import type { EditorProps } from '@tiptap/pm/view'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { useLingui } from '@lingui/react/macro'
import { useEffect, useMemo, useState } from 'react'
import type * as Y from 'yjs'
import {
  acceptFor,
  applyBlock,
  blockIds,
  chooseFiles,
  fileIds,
  floatingButtons,
  isFileId,
  blockMenu,
  editorAttributes,
  insertMention,
  mentionMenu,
  type MenuId,
} from './blocks.ts'
import { ShownFile, ShownImage, uploadFiles, uploads, type Uploading } from './attachments.ts'
import {
  LinkedContext,
  noLinks,
  ShownDocumentLink,
  type LinkedDocuments,
} from './document-link.tsx'
import { FloatBar } from './float-bar.tsx'
import { drawPerson } from './person-name.tsx'
import { passages as passageMarks, type PassageEvents } from './passages.ts'
import { finding } from './find.ts'
import { mentionCards } from './mention-cards.ts'
import { usePeople } from '../person-card.tsx'
import { suggestionMenu, type Picking } from './suggestion.ts'
import { SuggestionList } from './suggestion-list.tsx'
import { Twemoji } from './twemoji.ts'

// A member, a group, or a document linked by "@" (FR-F-13).

// Escape lets go of a selection, and with it the floating bar over it (the critique of 2026-12-01); an empty
// selection's Escape is left to whatever list "/" or "@" opened.
const letGoOfSelection: NonNullable<EditorProps['handleKeyDown']> = (view, event) => {
  // Alt+F10 goes from a selection to its floating bar (WAI-ARIA's toolbar pattern), the keyboard's way to it.
  if (event.altKey && event.key === 'F10' && !view.state.selection.empty) {
    const first = globalThis.document.querySelector<HTMLElement>(floatingButtons)
    first?.focus()
    return first !== null
  }
  if (event.key !== 'Escape' || view.state.selection.empty) return false
  const { to } = view.state.selection
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, to)))
  return true
}
export interface Person {
  readonly id: string
  readonly label: string
  readonly document?: true
}

interface DocumentEditorProps {
  readonly document: Y.Doc
  readonly readOnly: boolean
  // People to mention, found by what was typed after "@".
  readonly findPeople: (query: string) => Promise<readonly Person[]>
  // Documents the member may read, found by part of their title after "@", offered beside the people (FR-F-13).
  readonly findDocuments?: (query: string) => Promise<readonly Person[]>
  // The documents linked, as they are now.
  readonly linked?: LinkedDocuments
  // The connection and who the member is, for the cursors of others (FR-C-04).
  readonly collaboration?: {
    readonly provider: HocuspocusProvider
    readonly user: { readonly name: string; readonly color: string }
  }
  // Files attached where they are pasted, dropped or chosen from "/" (FR-C-10), for whoever may write.
  readonly uploading?: Uploading
  // An image made the document's cover (FR-C-10).
  readonly onCover?: (attachmentId: string) => void
  // What it offers: a git collection's profile, or the full one (FR-C-01).
  readonly profile?: Profile
  // Its name for assistive technology: a document's by default.
  readonly label?: string
  // The editor, once it is made: for a container that changes the text itself (an overlap resolved).
  readonly onEditor?: (editor: Editor) => void
  // Comments' passages marked in the text (FR-E-01, FR-E-04).
  readonly passages?: PassageEvents
  // A comment on the selection, offered on the floating bar to whoever reads (FR-E-01).
  readonly onComment?: () => void
}

export const DocumentEditor = ({
  document,
  readOnly,
  findPeople,
  findDocuments,
  linked,
  collaboration,
  uploading,
  onCover,
  label: named,
  profile = fullProfile,
  onEditor,
  passages,
  onComment,
}: DocumentEditorProps) => {
  const { t } = useLingui()
  const showPerson = usePeople()
  const [blocks, setBlocks] = useState<Picking<MenuId>>()
  const [mentions, setMentions] = useState<Picking<Person>>()
  const blockNames = useMemo<Readonly<Record<MenuId, string>>>(
    () => ({
      text: t`Text`,
      heading1: t`Heading 1`,
      heading2: t`Heading 2`,
      heading3: t`Heading 3`,
      bulletList: t`Bulleted list`,
      orderedList: t`Numbered list`,
      taskList: t`Task list`,
      table: t`Table`,
      codeBlock: t`Code block`,
      quote: t`Quote`,
      callout: t`Callout`,
      divider: t`Divider`,
      footnote: t`Footnote`,
      image: t`Image`,
      file: t`File`,
    }),
    [t],
  )

  const extensions = useMemo(
    () => [
      ...extensionsFor(profile).map((extension) =>
        extension.name === 'image'
          ? ShownImage
          : extension.name === 'attachment'
            ? ShownFile
            : extension.name === 'documentLink'
              ? ShownDocumentLink
              : extension,
      ),
      ...(uploading === undefined ? [] : [uploads(uploading)]),
      Collaboration.configure({ document }),
      ...(collaboration === undefined
        ? []
        : [
            CollaborationCaret.configure({
              provider: collaboration.provider,
              user: collaboration.user,
            }),
          ]),
      Twemoji,
      finding,
      ...(passages === undefined ? [] : [passageMarks(passages)]),
      ...(showPerson === undefined ? [] : [mentionCards(showPerson)]),
      suggestionMenu<MenuId>({
        ...blockMenu,
        find: (query) =>
          [...blockIds, ...(uploading === undefined ? [] : fileIds)].filter((id) =>
            blockNames[id].toLowerCase().includes(query.toLowerCase()),
          ),
        apply: (current, range, id) => {
          if (!isFileId(id)) {
            applyBlock(current, range, id)
            return
          }
          current.chain().focus().deleteRange(range).run()
          if (uploading === undefined) return
          chooseFiles(acceptFor(id), (files) => {
            uploadFiles(current, uploading, files, range.from)
          })
        },
        onChange: setBlocks,
      }),
      suggestionMenu<Person>({
        ...mentionMenu,
        find: async (query) => {
          if (query.trim() === '') return []
          const [people, documents] = await Promise.all([
            findPeople(query),
            findDocuments?.(query) ?? [],
          ])
          return [...people, ...documents]
        },
        apply: insertMention,
        onChange: setMentions,
      }),
    ],
    [
      document,
      collaboration,
      blockNames,
      findPeople,
      findDocuments,
      uploading,
      profile,
      passages,
      showPerson,
    ],
  )

  const label = named ?? t`Document`
  const editor = useEditor(
    {
      extensions,
      // Its base rules are in app.css: an injected <style> element is refused by the CSP (decision-22).
      injectCSS: false,
      editable: !readOnly,
      editorProps: {
        attributes: editorAttributes(label, readOnly),
        handleKeyDown: letGoOfSelection,
      },
    },
    [extensions],
  )

  // A right taken away while the page is open turns the editor read-only (FR-C-12); its attributes set
  // again in full, so it keeps its role (tiptap#8407), even before its view is mounted.
  useEffect(() => {
    editor.setOptions({
      editable: !readOnly,
      editorProps: {
        attributes: editorAttributes(label, readOnly),
        handleKeyDown: letGoOfSelection,
      },
    })
  }, [editor, readOnly, label])

  useEffect(() => {
    onEditor?.(editor)
  }, [editor, onEditor])

  // Where the floating bar goes: above the selection, while there is one and the member may write or comment.
  const commenting = onComment !== undefined
  const bar = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (
        !current.isInitialized ||
        (!current.isEditable && !commenting) ||
        current.state.selection.empty
      )
        return undefined
      const start = current.view.coordsAtPos(current.state.selection.from)
      return { left: Math.max(8, start.left), top: Math.max(8, start.top - 48) }
    },
  })

  return (
    <div className="relative">
      <LinkedContext value={linked ?? noLinks}>
        <EditorContent editor={editor} />
      </LinkedContext>
      {bar === undefined ? null : (
        <FloatBar
          editor={editor}
          at={bar}
          {...(onCover === undefined ? {} : { onCover })}
          {...(onComment === undefined ? {} : { onComment })}
        />
      )}
      {blocks === undefined ? null : (
        <SuggestionList
          label={t`Blocks`}
          picking={blocks}
          owner={editor.view.dom}
          empty={t`No block of that name.`}
          draw={(id) => ({ key: id, label: blockNames[id] })}
        />
      )}
      {mentions === undefined ? null : (
        <SuggestionList
          label={findDocuments === undefined ? t`People` : t`People and documents`}
          picking={mentions}
          owner={editor.view.dom}
          empty={t`Type a name to find someone or a group.`}
          draw={drawPerson}
        />
      )}
    </div>
  )
}
