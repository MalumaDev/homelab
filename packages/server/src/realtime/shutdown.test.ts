import { execFileSync } from 'node:child_process'
import { describe, expect, test } from 'vitest'
import { collab, eventually, type } from '../test/collab.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { idOf } from '../test/team.ts'

// An orderly stop (NFR-030, AC-NFR-030-2): the server stores, versions and commits what members typed before it
// exits, however recently they typed.
describe('an orderly stop', { timeout: 20_000 }, () => {
  test('AC-NFR-030-2 changes not yet stored, in a database and a git collection, are stored, versioned and committed before the server closes', async () => {
    const dataDir = temporary('homelab-shutdown-')
    // A minute between stores: nothing typed is stored before the stop unless the stop stores it.
    const context = await collab({ HOMELAB_DATA_DIR: dataDir, HOMELAB_COLLAB_DEBOUNCE_MS: '60000' })
    const { as, call, connect, db, open, server } = context
    const found = await gitCollection(context, dataDir)
    const runbook = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
        title: 'Runbook',
      }),
    )
    await found.committed('Create: Runbook')
    const inDatabase = await connect('sub-writer', open)
    const inGit = await connect('sub-writer', runbook)
    type(inDatabase.doc, 'typed in the database')
    type(inGit.doc, 'typed in git')
    await eventually(
      () => inDatabase.provider.unsyncedChanges === 0 && inGit.provider.unsyncedChanges === 0,
    )

    const started = Date.now()
    await server.close()
    expect(Date.now() - started).toBeLessThan(10_000)

    const stored = await db
      .selectFrom('documents')
      .select(['id', 'body'])
      .where('id', 'in', [open, runbook])
      .execute()
    expect(stored.find((row) => row.id === open)?.body).toContain('typed in the database')
    expect(stored.find((row) => row.id === runbook)?.body).toContain('typed in git')
    const versions = await db
      .selectFrom('versions')
      .select(['document_id', 'content'])
      .where('document_id', 'in', [open, runbook])
      .execute()
    expect(versions.map((row) => row.document_id).toSorted()).toEqual([open, runbook].toSorted())
    expect(
      execFileSync('git', ['-C', found.repository, 'log', '-1', '--format=%s'], {
        encoding: 'utf8',
      }).trim(),
    ).toBe('Edit: Runbook')
  })
})
