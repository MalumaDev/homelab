// The three-way merge of a git document (FR-C-06; decision-25 point 10): the last commit (base), the live
// document (ours) and the file brought in (theirs). Top-level blocks are compared by their JSON; a block changed
// on one side is taken; a block changed on both merges by its words, as git merges lines; where words changed on
// both, or the blocks no longer pair, both sides are kept, ours first, and the overlap is told. Nothing is lost.
import { getSchema, type JSONContent } from '@tiptap/core'
import { updateYFragment } from '@tiptap/y-tiptap'
import { diff3Merge, diffComm } from 'node-diff3'
import type * as Y from 'yjs'
import { fromMarkdown, toMarkdown } from './markdown.ts'
import { extensionsFor, type Profile } from './profiles.ts'
import { field, normalize } from './state.ts'

export interface Overlap {
  readonly base: readonly JSONContent[]
  readonly ours: readonly JSONContent[]
  readonly theirs: readonly JSONContent[]
}

const blocksOf = (document: JSONContent): JSONContent[] => document.content ?? []
const key = (block: JSONContent): string => JSON.stringify(block)
const parsed = (keys: readonly string[]): JSONContent[] =>
  keys.map((each): JSONContent => {
    const value: unknown = JSON.parse(each)
    return typeof value === 'object' && value !== null ? value : {}
  })

// A block's words, with the spaces between them, in the full profile's markdown, which keeps members and
// attachments by their identifiers; and the blocks words make, if they make any the profile holds.
const wordsOf = (block: JSONContent): string[] =>
  toMarkdown({ type: 'doc', content: [block] }, 'full').split(/(\s+)/)
const fromWords = (words: readonly string[], profile: Profile): JSONContent[] | undefined => {
  try {
    return blocksOf(normalize(fromMarkdown(words.join(''), 'full'), profile))
  } catch {
    return undefined
  }
}

// A block whose markdown reads back as itself, so that merging its words loses nothing.
const lossless = (block: JSONContent, profile: Profile): boolean =>
  JSON.stringify(fromWords(wordsOf(block), profile)) === JSON.stringify([block])

// One block changed on both sides, merged by its words; nothing when words changed on both overlap.
const byWords = (
  base: JSONContent,
  ours: JSONContent,
  theirs: JSONContent,
  profile: Profile,
): JSONContent[] | undefined => {
  if (![base, ours, theirs].every((block) => lossless(block, profile))) return undefined
  const regions = diff3Merge(wordsOf(ours), wordsOf(base), wordsOf(theirs), {
    excludeFalseConflicts: true,
  })
  if (regions.some((region) => region.conflict !== undefined)) return undefined
  return fromWords(
    regions.flatMap((region) => region.ok ?? []),
    profile,
  )
}

export const mergeDocuments = (
  base: JSONContent,
  ours: JSONContent,
  theirs: JSONContent,
  profile: Profile,
): { readonly document: JSONContent; readonly overlaps: readonly Overlap[] } => {
  const blocks: JSONContent[] = []
  const overlaps: Overlap[] = []
  const regions = diff3Merge(
    blocksOf(ours).map(key),
    blocksOf(base).map(key),
    blocksOf(theirs).map(key),
    { excludeFalseConflicts: true },
  )
  for (const region of regions) {
    if (region.conflict === undefined) {
      blocks.push(...parsed(region.ok ?? []))
      continue
    }
    const [was, a, b] = [region.conflict.o, region.conflict.a, region.conflict.b].map(parsed)
    if (was === undefined || a === undefined || b === undefined) continue
    // Blocks that still pair, each merged by its words, a pair whose words overlap kept on both sides; blocks
    // that no longer pair kept on both sides as a whole.
    if (was.length !== a.length || was.length !== b.length) {
      blocks.push(...a, ...b)
      overlaps.push({ base: was, ours: a, theirs: b })
      continue
    }
    for (const [at, block] of was.entries()) {
      const [mine, yours] = [a[at] ?? {}, b[at] ?? {}]
      const merged = byWords(block, mine, yours, profile)
      if (merged !== undefined) blocks.push(...merged)
      else {
        blocks.push(mine, yours)
        overlaps.push({ base: [block], ours: [mine], theirs: [yours] })
      }
    }
  }
  return { document: normalize({ type: 'doc', content: blocks }, profile), overlaps }
}

// The text of some blocks as words, each with the space after it.
const textOf = (node: JSONContent): string =>
  node.text ?? (node.content ?? []).map(textOf).join(node.type === 'doc' ? ' ' : '')
const wordsIn = (blocks: readonly JSONContent[]): string[] =>
  blocks
    .map(textOf)
    .join(' ')
    .match(/\S+\s*/g) ?? []

export interface WordChange {
  readonly text: string
  readonly change: 'same' | 'removed' | 'added'
}

// What changed, word by word, from one version of some blocks to another: for the merge editor to show
// (decision-25 point 11).
export const wordChanges = (
  before: readonly JSONContent[],
  after: readonly JSONContent[],
): WordChange[] => {
  const changes: WordChange[] = []
  const add = (words: readonly string[], change: WordChange['change']) => {
    if (words.length === 0) return
    const last = changes.at(-1)
    if (last?.change === change)
      changes[changes.length - 1] = { ...last, text: last.text + words.join('') }
    else changes.push({ text: words.join(''), change })
  }
  for (const part of diffComm(wordsIn(before), wordsIn(after))) {
    if (part.common === undefined) {
      add(part.buffer1, 'removed')
      add(part.buffer2, 'added')
    } else add(part.common, 'same')
  }
  return changes
}

// The merged document made the live one's state with the smallest change, as one Yjs change that merges with
// what is typed meanwhile.
export const applyMerged = (state: Y.Doc, document: JSONContent, profile: Profile): void => {
  const node = getSchema(extensionsFor(profile)).nodeFromJSON(document)
  state.transact(() => {
    updateYFragment(state, state.getXmlFragment(field), node, {
      mapping: new Map(),
      isOMark: new Map(),
    })
  })
}
