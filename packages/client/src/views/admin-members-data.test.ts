import { expect, test } from 'vitest'
import { groupsFrom } from './admin-members-data.ts'

test('AC-A-21-1 a local account’s groups: those offered and ticked, and any typed, each once', () => {
  expect(groupsFrom(['editors'], ' staff, ,editors,new-team ')).toEqual([
    'editors',
    'staff',
    'new-team',
  ])
  expect(groupsFrom([], '')).toEqual([])
})
