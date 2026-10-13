import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { gitIsRecentEnough, gitStore } from './git-store.ts'

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})
const temporary = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-git-'))
  dirs.push(dir)
  return dir
}

// Read with git itself, as anyone cloning the repository would (AC-B-02-1).
const git = (dir: string, ...args: readonly string[]): string =>
  execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()

const committer = { name: 'homelab', email: 'noreply@kb.example.test' }
const ann = { name: 'Ann Example', email: 'ann@example.test' }
const bo = { name: 'Bo Example', email: 'bo@example.test' }

// The git store (decision-25): one repository per collection, every change a commit by its people.
describe('the git store', () => {
  test('AC-D-01-2 a change is a commit: its first author the author, the others co-authors, the system the committer', async () => {
    const store = gitStore({ root: temporary(), committer })
    const repository = await store.create('c-1')
    const head = await repository.commit({
      writes: [['docs/Runbook.md', '---\nid: d-1\ntitle: Runbook\n---\n\nFirst steps\n']],
      removes: [],
      authors: [ann, bo],
      message: 'Edit: Runbook',
    })
    const dir = repository.dir
    expect(git(dir, 'rev-parse', 'HEAD')).toBe(head)
    expect(git(dir, 'log', '-1', '--format=%an <%ae>|%cn <%ce>|%s')).toBe(
      'Ann Example <ann@example.test>|homelab <noreply@kb.example.test>|Edit: Runbook',
    )
    expect(git(dir, 'log', '-1', '--format=%(trailers:key=Co-authored-by,valueonly)')).toBe(
      'Bo Example <bo@example.test>',
    )
    expect(git(dir, 'show', 'HEAD:docs/Runbook.md')).toContain('First steps')
    expect(git(dir, 'branch', '--show-current')).toBe('main')
    expect(await repository.head()).toBe(head)
  })

  test('a file moved and another removed in one commit; the working tree is the last commit', async () => {
    const store = gitStore({ root: temporary(), committer })
    const repository = await store.create('c-1')
    await repository.commit({
      writes: [
        ['docs/A.md', 'a\n'],
        ['docs/B.md', 'b\n'],
      ],
      removes: [],
      authors: [ann],
      message: 'Create: A, B',
    })
    await repository.commit({
      writes: [['docs/A/Child.md', 'a\n']],
      removes: ['docs/A.md', 'docs/B.md'],
      authors: [ann],
      message: 'Move: A',
    })
    const dir = repository.dir
    expect(git(dir, 'ls-files').split('\n')).toEqual(['docs/A/Child.md'])
    expect(git(dir, 'status', '--porcelain')).toBe('')
    expect(readFileSync(join(dir, 'docs', 'A', 'Child.md'), 'utf8')).toBe('a\n')
  })

  test('no hook a repository holds or names ever runs', async () => {
    const store = gitStore({ root: temporary(), committer })
    const repository = await store.create('c-1')
    const dir = repository.dir
    const marker = join(dir, 'ran')
    const hook = `#!/bin/sh\ntouch "${marker.replaceAll('\\', '/')}"\n`
    writeFileSync(join(dir, '.git', 'hooks', 'pre-commit'), hook, { mode: 0o755 })
    mkdirSync(join(dir, 'tracked-hooks'))
    writeFileSync(join(dir, 'tracked-hooks', 'pre-commit'), hook, { mode: 0o755 })
    git(dir, 'config', 'core.hooksPath', 'tracked-hooks')
    await repository.commit({
      writes: [['docs/A.md', 'a\n']],
      removes: [],
      authors: [ann],
      message: 'Edit: A',
    })
    expect(existsSync(marker)).toBe(false)
  })

  test('two commits at once to one repository both land, one after the other', async () => {
    const store = gitStore({ root: temporary(), committer })
    const repository = await store.create('c-1')
    await Promise.all(
      ['A', 'B', 'C', 'D'].map(async (name) =>
        repository.commit({
          writes: [[`docs/${name}.md`, `${name}\n`]],
          removes: [],
          authors: [ann],
          message: `Create: ${name}`,
        }),
      ),
    )
    expect(git(repository.dir, 'rev-list', '--count', 'HEAD')).toBe('5')
  })

  test('a path outside the repository, or into git’s own folder, is refused', async () => {
    const store = gitStore({ root: temporary(), committer })
    const repository = await store.create('c-1')
    for (const path of [
      '../escape.md',
      '/etc/passwd',
      'docs/../../x.md',
      '.git/config',
      'docs/.git/x',
    ]) {
      await expect(
        repository.commit({ writes: [[path, 'x']], removes: [], authors: [ann], message: 'x' }),
      ).rejects.toThrow(/path/)
    }
  })

  test('git older than 2.47.3 is refused at start', () => {
    expect(gitIsRecentEnough('git version 2.47.2')).toBe(false)
    expect(gitIsRecentEnough('git version 2.47.3')).toBe(true)
    expect(gitIsRecentEnough('git version 2.52.0.windows.1')).toBe(true)
  })
})
