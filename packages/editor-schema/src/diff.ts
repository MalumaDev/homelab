// The difference between two versions of a document (FR-D-04, AC-D-04-1): their top-level blocks compared by
// their JSON; a block in both, the same; blocks changed in place, paired one to one and compared by their words
// (the merge editor's word difference); the blocks left over added or removed whole.
import type { JSONContent } from '@tiptap/core'
import { diffComm } from 'node-diff3'
import { wordChanges, type WordChange } from './merge.ts'

export interface BlockChange {
  readonly change: 'same' | 'changed' | 'added' | 'removed'
  readonly words: readonly WordChange[]
}

const blocksOf = (document: JSONContent): JSONContent[] => document.content ?? []
const key = (block: JSONContent): string => JSON.stringify(block)

// A block whole, every word of it in one change.
const whole = (block: JSONContent, change: 'same' | 'added' | 'removed'): BlockChange => ({
  change,
  words: wordChanges([block], [block]).map((part) => ({ ...part, change })),
})

export const documentChanges = (before: JSONContent, after: JSONContent): BlockChange[] => {
  const was = blocksOf(before)
  const now = blocksOf(after)
  const byKey = new Map([...was, ...now].map((block) => [key(block), block]))
  const blockOf = (each: string): JSONContent => byKey.get(each) ?? {}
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
      const [old, fresh] = [removed[at] ?? {}, added[at] ?? {}]
      changes.push(
        old.type === fresh.type
          ? { change: 'changed', words: wordChanges([old], [fresh]) }
          : whole(old, 'removed'),
      )
      if (old.type !== fresh.type) changes.push(whole(fresh, 'added'))
    }
    changes.push(...removed.slice(paired).map((block) => whole(block, 'removed')))
    changes.push(...added.slice(paired).map((block) => whole(block, 'added')))
  }
  return changes
}
