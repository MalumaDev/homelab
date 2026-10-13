import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { git, gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

const setUp = async () => {
  const dataDir = temporary('homelab-git-realtime-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const found = await gitCollection(context, dataDir)
  const runbook = idOf(
    await context.call(
      context.as('sub-writer'),
      'POST',
      `/api/collections/${found.collection}/documents`,
      { title: 'Runbook' },
    ),
  )
  await found.committed('Create: Runbook')
  return { ...context, ...found, runbook }
}

// Real-time editing over a git collection's repository (FR-C-03, FR-C-05, FR-D-01; decision-25 points 4 and 5).
describe('real time in a git collection', { timeout: 20_000 }, () => {
  test('AC-D-01-3 two members type in a git document: the version is one commit, the first its author, the second a co-author', async () => {
    const { connect, runbook, repository, committed, body } = await setUp()
    const first = await connect('sub-writer', runbook)
    type(first.doc, 'from the first')
    await eventually(() => first.provider.unsyncedChanges === 0)
    const second = await connect('sub-admin', runbook)
    type(second.doc, 'from the second')
    await eventually(() => second.provider.unsyncedChanges === 0)
    first.provider.destroy()
    second.provider.destroy()

    await committed('Edit: Runbook')
    expect(
      git(
        repository,
        'log',
        '-1',
        '--format=%an <%ae>|%cn|%(trailers:key=Co-authored-by,valueonly)',
      ),
    ).toMatch(/^Writer <writer@example\.test>\|homelab\|Admin <noreply@/)
    const file = readFileSync(join(repository, 'docs', 'Runbook.md'), 'utf8')
    expect(file).toMatch(/\n---\n\nfrom the first\n\nfrom the second\n?$/)
    // AC-C-05-1: what the document holds is what its file holds, in the git profile.
    expect(
      file.endsWith(`
---

${await body('sub-writer', runbook)}`),
    ).toBe(true)
    expect(git(repository, 'status', '--porcelain')).toBe('')
  })

  test('AC-C-05-1 a git document with no kept state opens with its file’s text', async () => {
    const { db, connect, runbook, committed } = await setUp()
    const writer = await connect('sub-writer', runbook)
    type(writer.doc, 'in the file')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    writer.provider.destroy()
    await committed('Edit: Runbook')
    await db.deleteFrom('yjs_state').where('document_id', '=', runbook).execute()
    await db
      .updateTable('documents')
      .set({ content: null, body: '' })
      .where('id', '=', runbook)
      .execute()
    const reader = await connect('sub-admin', runbook)
    expect(holds(reader.doc, 'in the file')).toBe(true)
  })
})
