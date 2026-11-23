import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { gitHost } from '../test/git-host.ts'
import { gitStore, type Remote } from './git-store.ts'

const token = 'tok-remote-5e1d9c0a7b'
const person = { name: 'Ada Example', email: 'ada@example.test' }

const setUp = async () => {
  const host = await gitHost(token)
  const store = gitStore({
    root: mkdtempSync(join(tmpdir(), 'homelab-repos-')),
    committer: { name: 'homelab', email: 'noreply@kb.example.test' },
  })
  const remote = (name: string, given = token): Remote => ({
    address: host.address(name),
    branch: 'main',
    auth: { kind: 'token', token: given },
  })
  return { host, store, remote }
}

// A collection's repository and a remote branch (FR-G-01 to FR-G-04; decision-28 points 1 to 5).
describe('a repository and its remote', { timeout: 20_000 }, () => {
  test('fetched with a token in git’s environment; a wrong token refused, and never in what git says', async () => {
    const { host, store, remote } = await setUp()
    await host.repository('handbook', { 'README.md': 'Hello\n' })
    const repository = await store.create('c1')
    expect(await repository.fetch(remote('handbook'))).toMatch(/^[0-9a-f]{40}$/)
    const refused = await repository
      .fetch(remote('handbook', 'tok-wrong-000'))
      .catch((error: unknown) => String(error))
    expect(refused).toMatch(/git failed/)
    expect(refused).not.toContain('tok-wrong-000')
  })

  test('an empty remote has no branch yet', async () => {
    const { host, store, remote } = await setUp()
    await host.repository('empty')
    const repository = await store.create('c1')
    expect(await repository.fetch(remote('empty'))).toBeUndefined()
  })

  test('joined: the remote’s files outside the folder kept, the folder the system’s, both histories in one merge commit; pushed without force', async () => {
    const { host, store, remote } = await setUp()
    await host.repository('code', { 'src/main.c': 'int main;\n', 'docs/.keep': '' })
    const repository = await store.create('c1')
    await repository.commit({
      writes: [['docs/Guide.md', '# Guide\n']],
      removes: [],
      authors: [person],
      message: 'Create: Guide',
    })
    const theirs = await repository.fetch(remote('code'))
    const joined = await repository.joined(theirs, 'docs')
    await repository.push(remote('code'))
    expect(await host.file('code', 'src/main.c')).toBe('int main;')
    expect(await host.file('code', 'docs/Guide.md')).toBe('# Guide')
    expect(await host.file('code', 'docs/.keep')).toBeUndefined()
    const log = await host.log('code')
    expect(log).toContain('Someone|Start')
    expect(log).toContain('Ada Example|Create: Guide')
    expect(await repository.head()).toBe(joined)
  })

  test('the folder’s files on a branch, and whether one commit is in another’s history', async () => {
    const { host, store, remote } = await setUp()
    await host.repository('docs', { 'handbook/Setup.md': '# Setup\n', 'README.md': 'x\n' })
    const repository = await store.create('c1')
    const theirs = await repository.fetch(remote('docs'))
    if (theirs === undefined) throw new Error('no branch')
    expect(await repository.filesIn(theirs, 'handbook')).toEqual(['handbook/Setup.md'])
    expect(await repository.filesIn(theirs, 'docs')).toEqual([])
    expect(await repository.contains(await repository.head(), theirs)).toBe(false)
  })
})
