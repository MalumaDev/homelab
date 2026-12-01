// The difference between two versions of a document (FR-D-04, AC-D-04-1): their blocks of text compared by their JSON,
// a list's items, a quote's and a table's paragraphs each one block, so that two items never read as one; a block in
// both, the same; blocks changed in place, paired one to one and compared by their words (the merge editor's word
// difference); the blocks left over added or removed whole. Each block says what it is, a heading with its level, a
// list's item, a quote or code, for the difference to be drawn as the document is (the critique of 2026-12-01).
import type { JSONContent } from '@tiptap/core'
import { diffComm } from 'node-diff3'
import { wordChanges, type WordChange } from './merge.ts'

// What a block is, beyond a plain paragraph.
export type BlockKind =
  | { readonly type: 'heading'; readonly level: number }
  | { readonly type: 'item' }
  | { readonly type: 'quote' }
  | { readonly type: 'code' }

export interface BlockChange {
  readonly change: 'same' | 'changed' | 'added' | 'removed'
  readonly words: readonly WordChange[]
  // None for a plain paragraph.
  readonly kind?: BlockKind
}

// The blocks that hold others: their blocks of text are what is compared.
const holders = new Set([
  'bulletList',
  'orderedList',
  'taskList',
  'listItem',
  'taskItem',
  'blockquote',
  'callout',
  'table',
  'tableRow',
  'tableCell',
  'tableHeader',
])

interface Block {
  readonly node: JSONContent
  readonly kind?: BlockKind
}

// Every block of text, in reading order, with what it is: inside an item an item, inside a quote a quote.
const blocksOf = (document: JSONContent): Block[] => {
  const found: Block[] = []
  const walk = (nodes: readonly JSONContent[], within: BlockKind | undefined): void => {
    for (const node of nodes) {
      const type = node.type ?? ''
      if (holders.has(type)) {
        const inner: BlockKind | undefined =
          type === 'listItem' || type === 'taskItem'
            ? { type: 'item' }
            : type === 'blockquote' || type === 'callout'
              ? (within ?? { type: 'quote' })
              : within
        walk(node.content ?? [], inner)
      } else if (type === 'heading')
        found.push({ node, kind: { type: 'heading', level: Number(node.attrs?.['level'] ?? 1) } })
      else if (type === 'codeBlock') found.push({ node, kind: { type: 'code' } })
      else found.push(within === undefined ? { node } : { node, kind: within })
    }
  }
  walk(document.content ?? [], undefined)
  return found
}
const key = (block: Block): string => JSON.stringify([block.node, block.kind ?? null])
const kindOf = (block: Block): { readonly kind?: BlockKind } =>
  block.kind === undefined ? {} : { kind: block.kind }

// A block whole, every word of it in one change.
const whole = (block: Block, change: 'same' | 'added' | 'removed'): BlockChange => ({
  change,
  words: wordChanges([block.node], [block.node]).map((part) => ({ ...part, change })),
  ...kindOf(block),
})

export const documentChanges = (before: JSONContent, after: JSONContent): BlockChange[] => {
  const was = blocksOf(before)
  const now = blocksOf(after)
  const byKey = new Map([...was, ...now].map((block) => [key(block), block]))
  const blockOf = (each: string): Block => byKey.get(each) ?? { node: {} }
  const changes: BlockChange[] = []
  for (const part of diffComm(was.map(key), now.map(key))) {
    if (part.common !== undefined) {
      changes.push(...part.common.map((each) => whole(blockOf(each), 'same')))
      continue
    }
    const removed = part.buffer1.map(blockOf)
    const added = part.buffer2.map(blockOf)
    const paired = Math.min(removed.length, added.length)
    for (let at = 0; at < paired; at++) {
      const [old, fresh] = [removed[at] ?? { node: {} }, added[at] ?? { node: {} }]
      const alike =
        old.node.type === fresh.node.type &&
        JSON.stringify(old.kind ?? null) === JSON.stringify(fresh.kind ?? null)
      changes.push(
        alike
          ? { change: 'changed', words: wordChanges([old.node], [fresh.node]), ...kindOf(fresh) }
          : whole(old, 'removed'),
      )
      if (!alike) changes.push(whole(fresh, 'added'))
    }
    changes.push(...removed.slice(paired).map((block) => whole(block, 'removed')))
    changes.push(...added.slice(paired).map((block) => whole(block, 'added')))
  }
  return changes
}
