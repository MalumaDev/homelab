import { describe, expect, test } from 'vitest'
import { collectionNode, movedIn } from './tree-data.ts'

// Each member's own order of the collections in their sidebar (FR-B-22).
describe('the order of collections', () => {
  test('every member may move a collection, readers included: the order is theirs alone', () => {
    const node = collectionNode({
      id: 'c1',
      name: 'Team',
      kind: 'shared',
      storage: 'database',
      role: 'reader',
    })
    expect(node.may.move).toBe(true)
  })

  test('a collection moves one place up or down, and stays at either end', () => {
    expect(movedIn(['a', 'b', 'c'], 'c', -1)).toEqual(['a', 'c', 'b'])
    expect(movedIn(['a', 'b', 'c'], 'a', 1)).toEqual(['b', 'a', 'c'])
    expect(movedIn(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(movedIn(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
  })
})
