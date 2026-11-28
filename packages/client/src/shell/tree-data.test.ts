import { describe, expect, test } from 'vitest'
import { reordered } from '@homelab/contract/order'
import { around, collectionNode, neighbour, placement, type Layout } from './tree-data.ts'

// Each member's own order of the collections in their sidebar (FR-B-22).
describe('the order of collections', () => {
  test('every member may move a collection, readers included: the order is theirs alone', () => {
    const node = collectionNode({
      id: 'c1',
      name: 'Team',
      kind: 'shared',
      storage: 'database',
      role: 'reader',
      icon: null,
      archived: false,
      movedTo: null,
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

// Team holds Guide (with Setup and Teardown under it) and Notes; Archive is a collection one may only read;
// Other is another shared collection, holding Plan; Mine is a personal one, holding Diary.
const layout: Layout = {
  collections: new Map([
    ['team', { title: 'Team', canHold: true, shared: true }],
    ['archive', { title: 'Archive', canHold: false, shared: true }],
    ['other', { title: 'Other', canHold: true, shared: true }],
    ['mine', { title: 'Mine', canHold: true, shared: false }],
  ]),
  documents: new Map([
    ['guide', { title: 'Guide', collection: 'team', parent: null, index: 0, canHold: true }],
    ['notes', { title: 'Notes', collection: 'team', parent: null, index: 1, canHold: true }],
    ['setup', { title: 'Setup', collection: 'team', parent: 'guide', index: 0, canHold: true }],
    [
      'teardown',
      { title: 'Teardown', collection: 'team', parent: 'guide', index: 1, canHold: false },
    ],
    ['old', { title: 'Old', collection: 'archive', parent: null, index: 0, canHold: false }],
    ['plan', { title: 'Plan', collection: 'other', parent: null, index: 0, canHold: true }],
    ['diary', { title: 'Diary', collection: 'mine', parent: null, index: 0, canHold: true }],
  ]),
}

// Where a dragged document lands, and whether the move asks first (FR-B-23).
describe('dropping a document', () => {
  test('between its siblings it takes that place, without asking', () => {
    expect(placement(layout, 'teardown', 'setup', 'before')).toEqual({
      parentId: 'guide',
      collectionId: 'team',
      index: 0,
      asks: false,
      warns: false,
      destination: 'Guide',
    })
    expect(placement(layout, 'guide', 'notes', 'after')).toMatchObject({
      parentId: null,
      index: 1,
      asks: false,
    })
  })

  test('onto a document it goes under it, last, and asks first, naming it', () => {
    expect(placement(layout, 'notes', 'guide', 'on')).toMatchObject({
      parentId: 'guide',
      asks: true,
      destination: 'Guide',
    })
    expect(placement(layout, 'setup', 'notes', 'after')).toMatchObject({
      parentId: null,
      index: 2,
      asks: true,
      destination: 'Team',
    })
    expect(placement(layout, 'setup', 'team', 'on')).toMatchObject({ parentId: null, asks: true })
  })

  test('into another shared collection, onto its row or a document of it, asking and warning first', () => {
    expect(placement(layout, 'notes', 'other', 'on')).toMatchObject({
      parentId: null,
      collectionId: 'other',
      asks: true,
      warns: true,
      destination: 'Other',
    })
    expect(placement(layout, 'guide', 'plan', 'on')).toMatchObject({
      parentId: 'plan',
      collectionId: 'other',
      warns: true,
    })
  })

  test('never into itself or its children, a personal collection or out of one, among collections, or where one may only read', () => {
    expect(placement(layout, 'guide', 'setup', 'on')).toBeUndefined()
    expect(placement(layout, 'guide', 'guide', 'on')).toBeUndefined()
    expect(placement(layout, 'guide', 'setup', 'before')).toBeUndefined()
    expect(placement(layout, 'notes', 'old', 'after')).toBeUndefined()
    expect(placement(layout, 'notes', 'mine', 'on')).toBeUndefined()
    expect(placement(layout, 'diary', 'team', 'on')).toBeUndefined()
    expect(placement(layout, 'notes', 'archive', 'on')).toBeUndefined()
    expect(placement(layout, 'notes', 'team', 'before')).toBeUndefined()
    expect(placement(layout, 'notes', 'teardown', 'on')).toBeUndefined()
  })
})

describe('previous and next', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  test('AC-F-07-1 are the siblings before and after, in the editors’ order', () => {
    expect(around(list, 'b')).toEqual({ previous: { id: 'a' }, next: { id: 'c' } })
    expect(around(list, 'a')).toEqual({ next: { id: 'b' } })
    expect(around(list, 'c')).toEqual({ previous: { id: 'b' } })
    expect(around(list, 'x')).toEqual({})
  })
})
