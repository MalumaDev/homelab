// A document as a file (data-model.md, "Document files"; decision-19, decision-25): the one format of a
// collection's export archive and of a git collection's repository. The front matter, the names and the parsing;
// and a git document's body, where a mention is its member's e-mail address and an attachment its file's path
// (FR-C-01, FR-B-02, AC-C-01-2, AC-B-02-2).
import { posix } from 'node:path'
import { icon as iconSchema } from '@homelab/contract/icons'
import { documentTitleLimit } from '@homelab/contract/limits'
import { tagName } from '@homelab/contract/tags'
import { fromMarkdown, toMarkdown } from '@homelab/editor-schema/markdown'
import type { JSONContent } from '@tiptap/core'
import YAML from 'yaml'
import { z } from 'zod'

// Decision-19 point 10.
const frontMatterBytes = 64_000

// Front matter as decision-19 point 3 lists it; any other key is ignored.
export const frontMatter = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(1).max(documentTitleLimit),
  order: z.number().int().min(0).optional(),
  status: z.enum(['active', 'archived']).default('active'),
  tags: z.array(tagName).max(20).readonly().default([]),
  icon: iconSchema.nullable().default(null),
})

// A title as a file name every system takes: no separator or reserved character, no trailing dot or space.
export const fileName = (title: string): string =>
  title
    .replaceAll(/[<>:"/\\|?*\p{Cc}]/gu, '_')
    .replace(/[. ]+$/, '')
    .slice(0, 120) || '_'

// The same name for two siblings gets a number, as the import compares names without case.
export const uniqueNames = (titles: readonly string[]): string[] => {
  const taken = new Set<string>()
  return titles.map((title) => {
    const base = fileName(title)
    let name = base
    for (let n = 2; taken.has(name.normalize('NFC').toLowerCase()); n++) name = `${base} (${n})`
    taken.add(name.normalize('NFC').toLowerCase())
    return name
  })
}

export const markdown = (fields: Readonly<Record<string, unknown>>, body: string): string =>
  `---\n${YAML.stringify(fields)}---\n\n${body}`

// The front matter and the body of a file, or why it cannot be read.
export const parseFile = (
  text: string,
  fallbackTitle: string,
): { fields: z.infer<typeof frontMatter>; body: string } | undefined => {
  const match = /^---\r?\n([\s\S]*?)\r?\n?---\r?\n(?:\r?\n)?/.exec(text)
  const head = match?.[1] ?? ''
  if (head.length > frontMatterBytes) return undefined
  try {
    const parsed: unknown =
      match === null
        ? {}
        : YAML.parse(head, { schema: 'core', uniqueKeys: true, merge: false, maxAliasCount: 100 })
    const fields = frontMatter.safeParse({
      title: fallbackTitle,
      ...(typeof parsed === 'object' && parsed !== null ? parsed : {}),
    })
    return fields.success
      ? { fields: fields.data, body: match === null ? text : text.slice(match[0].length) }
      : undefined
  } catch {
    // Any failure, a stack overflow included, skips the file (decision-19 point 10).
    return undefined
  }
}

// What writing a git document's body needs: each mentioned member's address, each attachment's path from the
// document's file, the title of each document linked by `@` that the repository holds (FR-F-13).
export interface GitWriting {
  readonly addressOf: (memberId: string) => string | undefined
  readonly titleOf: (documentId: string) => string | undefined
  readonly pathOf: (attachmentId: string) => string | undefined
}

// And reading it: the member an address is, the attachment a path is.
export interface GitReading {
  readonly memberOf: (address: string) => string | undefined
  readonly attachmentOf: (path: string) => string | undefined
}

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// A copy of the document with each node below its root changed as `change` says, deepest first.
const mapped = (node: JSONContent, change: (node: JSONContent) => JSONContent): JSONContent =>
  node.content === undefined
    ? { ...node }
    : { ...node, content: node.content.map((child) => change(mapped(child, change))) }

export const toGitBody = (document: JSONContent, writing: GitWriting): string =>
  toMarkdown(
    mapped(document, (node) => {
      if (node.type === 'mention')
        return {
          ...node,
          attrs: { ...node.attrs, address: writing.addressOf(textOf(node.attrs?.['id'])) ?? null },
        }
      if (node.type === 'documentLink')
        return {
          ...node,
          attrs: { ...node.attrs, label: writing.titleOf(textOf(node.attrs?.['id'])) ?? null },
        }
      if (node.type === 'image' || node.type === 'attachment')
        return {
          ...node,
          attrs: { ...node.attrs, src: writing.pathOf(textOf(node.attrs?.['attachmentId'])) ?? '' },
        }
      return node
    }),
    'git',
  )

// Adjacent text nodes with the same marks joined into one, as the editor holds them.
const joined = (nodes: readonly JSONContent[]): JSONContent[] =>
  nodes.reduce<JSONContent[]>((all, node) => {
    const last = all.at(-1)
    if (
      last?.type === 'text' &&
      node.type === 'text' &&
      JSON.stringify(last.marks ?? []) === JSON.stringify(node.marks ?? [])
    ) {
      all[all.length - 1] = { ...last, text: `${last.text ?? ''}${node.text ?? ''}` }
      return all
    }
    return [...all, node]
  }, [])

export const fromGitBody = (body: string, reading: GitReading): JSONContent => {
  const read = mapped(fromMarkdown(body, 'git'), (node) => {
    if (node.type === 'mention') {
      const label = textOf(node.attrs?.['label'])
      const id = reading.memberOf(textOf(node.attrs?.['address']))
      // An address no member has is the text it shows.
      return id === undefined
        ? { type: 'text', text: `@${label}` }
        : { type: 'mention', attrs: { ...node.attrs, id, address: null } }
    }
    if (node.type === 'image' || node.type === 'attachment') {
      const src = textOf(node.attrs?.['src'])
      const id = reading.attachmentOf(src)
      // A path no attachment has is kept, for its file to be brought in (decision-25 point 9).
      return id === undefined
        ? node
        : { ...node, attrs: { ...node.attrs, attachmentId: id, src: null } }
    }
    return node
  })
  return mapped(read, (node) =>
    node.content === undefined ? node : { ...node, content: joined(node.content) },
  )
}

// Links between documents in a collection's files (FR-C-01, FR-B-13 to FR-B-15, AC-C-01-3, AC-B-13-2;
// data-model.md, "Document files"): in a file, a link to another document it holds is a relative link to that
// file; in the system, the document's address.

// A link's destination in markdown, `](destination)` or `](<destination>)`, with its title if it has one.
// ponytail: markdown text, not its syntax tree: a link written inside a code block changes too.
const linkDestination = /\]\((<[^>\n]*>|[^)\s]+)((?:\s+"(?:[^"\\n]|\.)*")?)\)/g

// Each link's destination changed as `change` says, or left as it is.
export const rewriteLinks = (
  text: string,
  change: (destination: string) => string | undefined,
): string =>
  text.replaceAll(linkDestination, (whole, raw: string, title: string) => {
    const changed = change(raw.startsWith('<') ? raw.slice(1, -1) : raw)
    if (changed === undefined) return whole
    return `](${/[\s()]/.test(changed) ? `<${changed}>` : changed}${title})`
  })

// A link by "@" (FR-F-13) whose destination names a document, shown with its title as `titleOf` gives it.
const atLink = /\[@([^\]\n]*)\]\((<[^>\n]*>|[^)\s]+)\)/g

export const retitleLinks = (
  text: string,
  titleOf: (destination: string) => string | undefined,
): string =>
  text.replaceAll(atLink, (whole, _label: string, raw: string) => {
    const title = titleOf(raw.startsWith('<') ? raw.slice(1, -1) : raw)
    return title === undefined ? whole : `[@${title.replaceAll(/[[\]]/g, '')}](${raw})`
  })

// A file name in a link: what would end the link or be read as an escape written as one.
export const linkName = (name: string): string =>
  name.replaceAll(
    /[ ()%]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

// The document a link names by its address in the system, from `origin` or from the root, and its heading.
export const documentLinkOf = (
  destination: string,
  origin: string,
): { readonly id: string; readonly fragment: string } | undefined => {
  const path = destination.startsWith(`${origin}/`) ? destination.slice(origin.length) : destination
  const found = new RegExp(`^/documents/(${uuid})(#.*)?$`).exec(path)
  return found === null ? undefined : { id: found[1] ?? '', fragment: found[2] ?? '' }
}

// One file as a link from another: relative, each name escaped.
export const fileLink = (from: string, to: string): string =>
  posix.relative(posix.dirname(from), to).split('/').map(linkName).join('/')

// The `.md` file a relative link names, from the file holding it, and its heading; nothing for an address, a path
// from the root or a link to anything else.
export const fileOf = (
  from: string,
  destination: string,
): { readonly path: string; readonly fragment: string } | undefined => {
  if (/^[a-z][a-z0-9+.-]*:/i.test(destination) || /^[/#]/.test(destination)) return undefined
  const cut = destination.indexOf('#')
  const path = cut === -1 ? destination : destination.slice(0, cut)
  if (!path.toLowerCase().endsWith('.md')) return undefined
  try {
    return {
      path: posix.normalize(posix.join(posix.dirname(from), decodeURIComponent(path))),
      fragment: cut === -1 ? '' : destination.slice(cut),
    }
  } catch {
    return undefined
  }
}
