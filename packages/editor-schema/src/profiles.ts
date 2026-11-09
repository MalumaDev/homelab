// The editor's extensions, one set shared by the browser and, headless, the server (components.md rule 5,
// decision-6, decision-21), in two profiles (FR-C-01): the full one, and a git collection's, holding only what
// plain markdown writes so that its files stay plain markdown (FR-B-02).
import type { AnyExtension } from '@tiptap/core'
import { Highlight } from '@tiptap/extension-highlight'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'
import { Table, TableCell, TableHeader, TableKit } from '@tiptap/extension-table'
import { TextAlign } from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { StarterKit } from '@tiptap/starter-kit'
import { common, createLowlight } from 'lowlight'
import { AttachedFile, AttachedImage, GitFile, GitImage } from './attachments.ts'
import { Callout } from './callout.ts'
import { DocumentLink } from './document-link.ts'
import { Footnote, FootnoteReference } from './footnotes.ts'
import { Indent } from './indent.ts'
import { GitMention, MentionLink } from './mention.ts'
import { FencedCodeBlock, SafeLink } from './safe-markdown.ts'

export type Profile = 'full' | 'git'

// A database collection's documents hold the full profile; a git collection's, the git one (FR-C-01).
export const fullProfile: Profile = 'full'
export const gitProfile: Profile = 'git'

const lowlight = createLowlight(common)

// Tiptap writes a table with a blank line before and after it, which a git file's diff would show on every
// save; the table itself is unchanged.
const TrimmedTable = Table.extend({
  renderMarkdown(node, helpers, context) {
    return this.parent?.(node, helpers, context).trim() ?? ''
  },
})

// What both profiles hold. Collaboration brings its own undo, so StarterKit's is off (decision-21); a git
// file writes mentions and attachments its own way (decision-25).
const shared = (git: boolean): AnyExtension[] => [
  StarterKit.configure({
    undoRedo: false,
    codeBlock: false,
    link: false,
    underline: git ? false : {},
  }),
  FencedCodeBlock.configure({ lowlight }),
  SafeLink,
  TaskList,
  TaskItem.configure({ nested: true }),
  git ? GitMention : MentionLink,
  DocumentLink,
  Callout,
  FootnoteReference,
  Footnote,
  git ? GitImage : AttachedImage,
  git ? GitFile : AttachedFile,
]

export const extensionsFor = (profile: Profile): AnyExtension[] =>
  profile === 'full'
    ? [
        ...shared(false),
        TableKit.configure({ table: false }),
        TrimmedTable,
        TextStyle,
        Color,
        Highlight.configure({ multicolor: true }),
        Superscript,
        Subscript,
        TextAlign.configure({ types: ['heading', 'paragraph'] }),
        Indent,
      ]
    : [
        ...shared(true),
        // Plain cells only: one paragraph each, as a markdown table holds them.
        TableKit.configure({ table: false, tableCell: false, tableHeader: false }),
        TrimmedTable,
        TableCell.extend({ content: 'paragraph' }),
        TableHeader.extend({ content: 'paragraph' }),
      ]
