import { describe, expect, test } from 'vitest'
import { emojiEntries, findEmoji, findIcons } from './icon-search.ts'

// Finding icons and emoji by what the member types (FR-B-20, decision-20 point 3).
describe('icon search', () => {
  test('a Lucide icon is found by its name, words apart or joined', () => {
    const names = ['arrow-up', 'rocket', 'book-open']
    expect(findIcons(names, 'Rocket')).toEqual(['rocket'])
    expect(findIcons(names, 'arrow up')).toEqual(['arrow-up'])
    expect(findIcons(names, '')).toEqual(names)
  })

  test('an emoji is found by its name or keywords in Italian, then English, without accents or case', () => {
    const it = [
      { hexcode: '1F680', unicode: '🚀', label: 'razzo', group: 5, tags: ['astronave'] },
      { hexcode: '2615', unicode: '☕', label: 'caffè', group: 4 },
      { hexcode: '1F3FB', unicode: '🏻', label: 'carnagione chiara', group: 2 },
    ]
    const en = [{ hexcode: '1F680', unicode: '🚀', label: 'rocket', group: 5 }]
    const entries = emojiEntries(it, en)
    expect(entries.map((each) => each.emoji)).toEqual(['🚀', '☕'])
    expect(findEmoji(entries, 'ASTRONAVE')[0]?.label).toBe('razzo')
    expect(findEmoji(entries, 'rocket')[0]?.label).toBe('razzo')
    expect(findEmoji(entries, 'caffe')[0]?.emoji).toBe('☕')
  })
})
