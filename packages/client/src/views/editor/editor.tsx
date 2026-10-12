// The document's editor (FR-C-01 to FR-C-04, FR-C-15): the shared extension set (decision-21) over the
// document's Yjs state, the floating bar on a selection, "/" for blocks and "@" for people, other people's
// cursors, emoji drawn by Twemoji. A reader reads it with nothing to change. A view: it is given the Yjs
// document, and the connection when there is one.
import { extensionsFor, fullProfile } from '@homelab/editor-schema/profiles'
import type { HocuspocusProvider } from '@hocuspocus/provider'
import { Collaboration } from '@tiptap/extension-collaboration'
import { CollaborationCaret } from '@tiptap/extension-collaboration-caret'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { useLingui } from '@lingui/react/macro'
import { useEffect, useMemo, useState } from 'react'
import type * as Y from 'yjs'
import {
  applyBlock,
  blockIds,
  blockMenu,
  editorAttributes,
  insertMention,
  mentionMenu,
  type BlockId,
} from './blocks.ts'
import { FloatBar } from './float-bar.tsx'
import { suggestionMenu, type Picking } from './suggestion.ts'
import { SuggestionList } from './suggestion-list.tsx'
import { Twemoji } from './twemoji.ts'

export interface Person {
  readonly id: string
  readonly label: string
}

interface DocumentEditorProps {
  readonly document: Y.Doc
  readonly readOnly: boolean
  // People to mention, found by what was typed after "@".
  readonly findPeople: (query: string) => Promise<readonly Person[]>
  // The connection and who the member is, for the cursors of others (FR-C-04).
  readonly collaboration?: {
    readonly provider: HocuspocusProvider
    readonly user: { readonly name: string; readonly color: string }
  }
}

export const DocumentEditor = ({
  document,
  readOnly,
  findPeople,
  collaboration,
}: DocumentEditorProps) => {
  const { t } = useLingui()
  const [blocks, setBlocks] = useState<Picking<BlockId>>()
  const [mentions, setMentions] = useState<Picking<Person>>()
  const blockNames = useMemo<Readonly<Record<BlockId, string>>>(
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
    }),
    [t],
  )

  const extensions = useMemo(
    () => [
      ...extensionsFor(fullProfile),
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
      suggestionMenu<BlockId>({
        ...blockMenu,
        find: (query) =>
          blockIds.filter((id) => blockNames[id].toLowerCase().includes(query.toLowerCase())),
        apply: applyBlock,
        onChange: setBlocks,
      }),
      suggestionMenu<Person>({
        ...mentionMenu,
        find: async (query) => (query.trim() === '' ? [] : findPeople(query)),
        apply: insertMention,
        onChange: setMentions,
      }),
    ],
    [document, collaboration, blockNames, findPeople],
  )

  const label = t`Document`
  const editor = useEditor(
    {
      extensions,
      // Its base rules are in app.css: an injected <style> element is refused by the CSP (decision-22).
      injectCSS: false,
      editable: !readOnly,
      editorProps: { attributes: editorAttributes(label, readOnly) },
    },
    [extensions],
  )

  // A right taken away while the page is open turns the editor read-only (FR-C-12); its attributes set
  // again in full, so it keeps its role (tiptap#8407), even before its view is mounted.
  useEffect(() => {
    editor.setOptions({
      editable: !readOnly,
      editorProps: { attributes: editorAttributes(label, readOnly) },
    })
  }, [editor, readOnly, label])

  // Where the floating bar goes: above the selection, while there is one and the member may write.
  const bar = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current.isInitialized || !current.isEditable || current.state.selection.empty)
        return undefined
      const start = current.view.coordsAtPos(current.state.selection.from)
      return { left: Math.max(8, start.left), top: Math.max(8, start.top - 48) }
    },
  })

  return (
    <div className="relative">
      <EditorContent editor={editor} />
      {bar === undefined ? null : <FloatBar editor={editor} at={bar} />}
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
          label={t`People`}
          picking={mentions}
          owner={editor.view.dom}
          empty={t`Type a name to find someone.`}
          draw={(person) => ({ key: person.id, label: person.label })}
        />
      )}
    </div>
  )
}
