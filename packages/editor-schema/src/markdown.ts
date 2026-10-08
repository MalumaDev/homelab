// Markdown made from a document, and read back where it comes from outside: imports, agents, a git
// collection's files (FR-C-02, decision-21). Each conversion has its own `marked`, so tokenizers registered
// for one never reach another (tiptap#8316). No DOM is needed, on the server or in the browser.
import type { JSONContent } from '@tiptap/core'
import { MarkdownManager } from '@tiptap/markdown'
import { Marked, marked } from 'marked'
import { extensionsFor, type Profile } from './profiles.ts'
import { normalize } from './state.ts'

// A `marked` of its own, in the shape MarkdownManager declares (the global one): what it calls (`use`,
// `setOptions`, `lexer`, `Lexer`, `defaults`) comes from the new instance, never from the global.
const isolatedMarked = (): typeof marked => {
  const own = new Marked()
  const isolated = Object.assign((source: string) => own.parse(source, { async: false }), marked, {
    use: own.use.bind(own),
    setOptions: own.setOptions.bind(own),
    lexer: own.lexer.bind(own),
    Lexer: own.Lexer,
    parse: own.parse.bind(own),
    parseInline: own.parseInline.bind(own),
  })
  // Read live: `use` replaces the instance's defaults with the tokenizers it adds.
  return Object.defineProperty(isolated, 'defaults', { get: () => own.defaults })
}

const managerFor = (profile: Profile) =>
  new MarkdownManager({ marked: isolatedMarked(), extensions: extensionsFor(profile) })

export const toMarkdown = (document: JSONContent, profile: Profile): string =>
  managerFor(profile).serialize(document)

export const fromMarkdown = (markdown: string, profile: Profile): JSONContent =>
  normalize(managerFor(profile).parse(markdown), profile)
