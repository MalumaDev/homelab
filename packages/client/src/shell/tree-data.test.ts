import { describe, expect, test } from 'vitest'
import { reordered } from '@homelab/contract/order'
import { collectionNode, neighbour } from './tree-data.ts'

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

  test('a collection moved up goes before the one above it, moved down after the one below', () => {
    expect(neighbour(['a', 'b', 'c'], 'c', -1)).toEqual({ target: 'b', position: 'before' })
    expect(neighbour(['a', 'b', 'c'], 'a', 1)).toEqual({ target: 'b', position: 'after' })
    expect(neighbour(['a', 'b', 'c'], 'a', -1)).toBeUndefined()
    expect(neighbour(['a', 'b', 'c'], 'c', 1)).toBeUndefined()
  })

  test('collections dropped before or after another take that place, the rest keeping theirs', () => {
    expect(reordered(['a', 'b', 'c', 'd'], ['d'], 'b', 'before')).toEqual(['a', 'd', 'b', 'c'])
    expect(reordered(['a', 'b', 'c', 'd'], ['a'], 'c', 'after')).toEqual(['b', 'c', 'a', 'd'])
    expect(reordered(['a', 'b', 'c'], ['b'], 'b', 'after')).toEqual(['a', 'b', 'c'])
  })
})
