import { describe, expect, test } from 'vitest'
import { commentRuns, mentionQuery, storedText } from './comments-data.ts'

// Mentions in a comment's plain text (FR-E-01, FR-E-05): `@` and a name while it is written, kept as the link a
// document's markdown writes, `[@Ann](mention:<id>)`, so that whom it mentions is known.
describe("a comment's mentions", () => {
  test('the name typed after @ is what the list is asked for', () => {
    expect(mentionQuery('Ask @Pla')).toBe('Pla')
    expect(mentionQuery('@')).toBe('')
    expect(mentionQuery('ann@example')).toBeUndefined()
    expect(mentionQuery('Ask @Platform team')).toBeUndefined()
  })

  test('the people chosen are kept as links, the longest name first; a name typed by hand stays text', () => {
    const chosen = new Map([
      ['Ann', 'm-ann'],
      ['Ann Example', 'm-ann-example'],
      ['Platform team', 'group:Platform team'],
    ])
    expect(storedText('@Annè', new Map([['Ann', 'm-ann']]))).toBe('@Annè')
    expect(storedText('@Ann Example and @Platform team, not @Bo', chosen)).toBe(
      '[@Ann Example](mention:m-ann-example) and [@Platform team](mention:group%3APlatform%20team), not @Bo',
    )
  })

  test('a kept comment is read back as text and mentions', () => {
    expect(commentRuns('Hi [@Platform team](mention:group%3APlatform%20team)!')).toEqual([
      { text: 'Hi ' },
      { text: '@Platform team', mention: 'group:Platform team' },
      { text: '!' },
    ])
  })
})
