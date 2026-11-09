import { describe, expect, test } from 'vitest'
import { fromGitBody, toGitBody } from './document-files.ts'

const members = new Map([['m-ann', { address: 'ann@example.test', label: 'Ann Example' }]])
const files = new Map([['a-chart', 'assets/chart.png']])

const writing = {
  addressOf: (id: string) => members.get(id)?.address,
  pathOf: (id: string) => files.get(id),
  titleOf: () => undefined,
}
const reading = {
  memberOf: (address: string) => [...members].find(([, member]) => member.address === address)?.[0],
  attachmentOf: (path: string) => [...files].find(([, each]) => each === path)?.[0],
}

const document = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Ask ' },
        { type: 'mention', attrs: { id: 'm-ann', label: 'Ann Example' } },
      ],
    },
    { type: 'image', attrs: { attachmentId: 'a-chart', alt: 'Chart' } },
  ],
}

// A git document's body as its file holds it, and back (FR-C-01, FR-B-02, AC-C-01-2, AC-B-02-2; decision-25).
describe('a git document’s body', () => {
  test('AC-C-01-2 AC-B-02-2 written with addresses and paths, read back to the same members and attachments', () => {
    const body = toGitBody(document, writing)
    expect(body).toBe('Ask [@Ann Example](mailto:ann@example.test)\n\n![Chart](assets/chart.png)')
    expect(body).not.toMatch(/m-ann|a-chart/)
    expect(fromGitBody(body, reading)).toMatchObject(document)
  })

  test('an address no member has is the text it shows; a path no attachment has stays to be brought in', () => {
    const read = fromGitBody(
      'Ask [@Zed](mailto:zed@example.test)\n\n![New](assets/new.png)',
      reading,
    )
    expect(read.content?.[0]?.content).toEqual([{ type: 'text', text: 'Ask @Zed' }])
    expect(read.content?.[1]).toMatchObject({
      type: 'image',
      attrs: { attachmentId: '', src: 'assets/new.png' },
    })
  })
})
