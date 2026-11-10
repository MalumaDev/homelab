import { describe, expect, test } from 'vitest'
import { indexPending } from '../search/search-index.ts'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const titles = (answer: unknown): string[] => {
  const documents = field(answer, 'documents')
  return Array.isArray(documents)
    ? documents.map((each: unknown) => String(field(each, 'title')))
    : []
}

// A document whose text links to another: by "@" (FR-F-13), or by a link to its address (FR-C-01).
const linking = (target: string, by: 'at' | 'address') =>
  JSON.stringify({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          by === 'at'
            ? { type: 'documentLink', attrs: { id: target } }
            : {
                type: 'text',
                text: 'Open',
                marks: [
                  { type: 'link', attrs: { href: `https://kb.example.test/documents/${target}` } },
                ],
              },
        ],
      },
    ],
  })

// The documents linking to one (FR-F-14), written as each is stored, read among those the member may read.
describe('the documents linking to a document', () => {
  test('AC-F-14-1 three documents link to a fourth, one where the member may not read: the member sees the two others', async () => {
    const { as, call, db, team: collection, open, secret } = await team()
    const made = async (title: string) =>
      idOf(
        await call(as('sub-admin'), 'POST', `/api/collections/${collection}/documents`, { title }),
      )
    const runbook = await made('Runbook')
    const checklist = await made('Checklist')
    const written = async (id: string, content: string) =>
      db.updateTable('documents').set({ content }).where('id', '=', id).execute()
    await written(runbook, linking(open, 'at'))
    await written(checklist, linking(open, 'address'))
    await written(secret, linking(open, 'at'))
    await indexPending(db)

    const reader = await call(as('sub-reader'), 'GET', `/api/documents/${open}/links`)
    expect(reader.statusCode).toBe(200)
    expect(titles(reader.json()).toSorted()).toEqual(['Checklist', 'Runbook'])
    const editor = await call(as('sub-writer'), 'GET', `/api/documents/${open}/links`)
    expect(titles(editor.json()).toSorted()).toEqual(['Checklist', 'Runbook', 'Secret'])

    // A link taken out is no longer listed.
    await written(runbook, JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] }))
    await indexPending(db)
    expect(
      titles((await call(as('sub-reader'), 'GET', `/api/documents/${open}/links`)).json()),
    ).toEqual(['Checklist'])
  })

  test('a document the member may not read is not there', async () => {
    const { as, call, secret } = await team()
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${secret}/links`)).statusCode).toBe(
      404,
    )
  })
})
