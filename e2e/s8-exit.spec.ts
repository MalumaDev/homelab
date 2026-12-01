// S8's exit (docs/plans/s8-agents.md, step 9), as a member and two agents walk it against the system: a member makes a
// read-only token and a read-and-write one, each shown once; an agent with the first, over MCP from another machine,
// is offered only the reading tools, searches, reads a long document's outline and one section; an agent with the
// second, over the command line downloaded from the system, writes that document and replaces a passage of it while
// the member has it open, who sees the change arrive as the agent's; a change with the first is refused in words it
// can act on; the history and the audit show the agent with its member; a revoked token is refused at once; the
// tokens page in Italian. On every browser and size of playwright.config.ts, with an accessibility check. An agent's
// commit in a bound git collection and the token budget are the server's tests (`push.test.ts` AC-G-02-2 against a
// git host, `mcp.test.ts` AC-NFR-051-1).
import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { expect, type Locator, type Page } from '@playwright/test'
import { created, newCollection } from './home.ts'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// Each member in a browser of their own, as the project sets it up.
const it = base.extend<{ readonly member: (account: string) => Promise<Page> }>({
  member: async ({ browser, watch }, provide, testInfo) => {
    const { baseURL, viewport, userAgent } = testInfo.project.use
    await provide(async (account) => {
      const context = await browser.newContext({
        ...(baseURL === undefined ? {} : { baseURL }),
        ...(viewport === undefined ? {} : { viewport }),
        ...(userAgent === undefined ? {} : { userAgent }),
      })
      await watch(context)
      const page = await context.newPage()
      await page.goto('/')
      await page.getByRole('button', { name: account }).click()
      await expect(page.getByRole('button', { name: /^(Notifications|Notifiche)/ })).toBeVisible()
      return page
    })
  },
})

it.beforeEach(() => {
  it.slow()
})

// A button pressed from the keyboard: focused, then Enter.
const press = async (button: Locator): Promise<void> => {
  await button.focus()
  await button.press('Enter')
}

const textOf = (result: unknown): string => {
  const content: unknown =
    typeof result === 'object' && result !== null ? Reflect.get(result, 'content') : undefined
  const first: unknown = Array.isArray(content) ? content[0] : undefined
  const text: unknown =
    typeof first === 'object' && first !== null ? Reflect.get(first, 'text') : undefined
  return typeof text === 'string' ? text : ''
}

// A token made on the tokens page, read from where it is shown once, then dismissed.
const makeToken = async (page: Page, name: string, writes: boolean): Promise<string> => {
  await press(page.getByRole('button', { name: 'Make a token' }))
  await page.getByLabel('Name', { exact: true }).fill(name)
  if (writes) await page.getByRole('radiogroup').getByText('Reads and writes').click()
  await press(page.getByRole('button', { name: 'Make the token' }))
  const shown = page.getByLabel(`The token “${name}”`)
  await expect(shown).toBeVisible()
  const token = await shown.inputValue()
  await accessible(page)
  await press(page.getByRole('button', { name: 'Done', exact: true }))
  await expect(shown).toBeHidden()
  await expect(page.getByRole('button', { name: `Revoke ${name}` })).toBeVisible()
  await expect(page.locator('body')).not.toContainText(token)
  return token
}

// Forty sections, each a heading and a paragraph.
const longRunbook = Array.from(
  { length: 40 },
  (_, n) =>
    `## Step ${String(n + 1)}\n\nCheck the service named step-${String(n + 1)} and write down what it answers.`,
).join('\n\n')

it('AC-G-10-1 AC-G-14-1 AC-G-14-2 AC-G-20-1 AC-G-09-1 AC-G-08-1 a member’s two tokens, one agent over MCP that only reads, one over the command line that writes while she reads along', async ({
  member,
}, testInfo) => {
  const baseURL = testInfo.project.use.baseURL ?? ''
  const project = `${testInfo.project.name} ${String(Date.now())}`
  const reader = `Reader agent ${project}`
  const writer = `Writer agent ${project}`
  const grace = await member('Grace Example')
  const tokens = { reads: '', writes: '' }

  await it.step(
    'the member makes a read-only token and a read-and-write one, each shown once',
    async () => {
      const menu = grace.getByRole('button', { name: /Grace Example/ })
      await press(menu)
      await grace.getByRole('link', { name: 'Your agent tokens' }).click()
      await expect(
        grace.getByRole('heading', { level: 1, name: 'Your agent tokens' }),
      ).toBeVisible()
      tokens.reads = await makeToken(grace, reader, false)
      tokens.writes = await makeToken(grace, writer, true)
      const rows = grace.getByRole('row')
      await expect(rows.filter({ hasText: reader })).toContainText('Only reads')
      await expect(rows.filter({ hasText: writer })).toContainText('Reads and writes')
    },
  )

  // The command-line client as an agent with a shell downloads it, and runs it with the token in its environment.
  const folder = mkdtempSync(join(tmpdir(), 'homelab-e2e-agent-'))
  const client = join(folder, 'homelab.mjs')
  const run = async (token: string, ...args: readonly string[]) =>
    new Promise<{ code: number; out: string; err: string }>((resolve) => {
      execFile(
        process.execPath,
        [client, ...args],
        { env: { PATH: process.env['PATH'] ?? '', HOMELAB_URL: baseURL, HOMELAB_TOKEN: token } },
        (error, out, err) => {
          resolve({ code: error === null ? 0 : Number(error.code ?? 1), out, err })
        },
      )
    })
  let document = ''
  await it.step(
    'the writing agent downloads the command-line client and writes a long document',
    async () => {
      const served = await grace.request.get('/agents/homelab.mjs')
      expect(served.ok()).toBe(true)
      writeFileSync(client, await served.text())
      expect(await (await grace.request.get('/agents/SKILL.md')).text()).toContain(
        '/agents/homelab.mjs',
      )
      await newCollection(grace)
      const name = `Agents ${project}`
      await grace.getByLabel('Name').fill(name)
      await grace.getByRole('button', { name: 'Create collection' }).click()
      const collection = (await created(grace, name)).split('/').at(-1) ?? ''
      const made = await run(
        tokens.writes,
        'create',
        '--title',
        'Runbook',
        '--collection',
        collection,
      )
      expect(made.err).toBe('')
      document = /Created (\S+)/.exec(made.out)?.[1] ?? ''
      const appended = await run(tokens.writes, 'append', document, '--markdown', longRunbook)
      expect(appended.code).toBe(0)
      expect(appended.out).toContain('Step 40  [step-40]')
    },
  )

  await it.step(
    'the reading agent, over MCP: only the reading tools, a search, the outline and one section; a change refused in words it can act on',
    async () => {
      const agent = new Client({ name: 'e2e-agent', version: '1.0.0' })
      await agent.connect(
        new StreamableHTTPClientTransport(new URL(`${baseURL}/mcp`), {
          requestInit: { headers: { authorization: `Bearer ${tokens.reads}` } },
        }),
      )
      const { tools } = await agent.listTools()
      expect(tools.map((tool) => tool.name).toSorted()).toEqual(
        [
          'list_collections',
          'list_documents',
          'read_comments',
          'read_document',
          'search',
        ].toSorted(),
      )
      // Found once indexed, a moment after it was written.
      await expect
        .poll(
          async () =>
            textOf(await agent.callTool({ name: 'search', arguments: { words: 'step-20' } })),
          {
            timeout: 20_000,
          },
        )
        .toContain(document)
      const outline = textOf(
        await agent.callTool({ name: 'read_document', arguments: { id: document, outline: true } }),
      )
      expect(outline).toContain('step-40')
      const section = textOf(
        await agent.callTool({
          name: 'read_document',
          arguments: { id: document, section: 'step-20' },
        }),
      )
      expect(section).toContain('step-20')
      expect(section).not.toContain('step-21')
      await agent.close()
      const refused = await run(
        tokens.reads,
        'replace',
        document,
        '--old',
        'step-2 and',
        '--new',
        'x',
      )
      expect(refused.code).toBe(1)
      expect(refused.err.trim()).toBe(
        'This token only reads: its member makes one that also writes.',
      )
    },
  )

  await it.step(
    'the writing agent replaces a passage while the member reads along: it arrives as the agent’s',
    async () => {
      await grace.goto(`/documents/${document}`)
      // Open in the editor, connected: before, the page may show the stored text while it loads, and an agent's
      // change then reaches a document no one has open, with no one to be shown present to (task-121).
      await expect(
        grace
          .getByRole('textbox', { name: 'Document' })
          .getByText('Check the service named step-1 and write down'),
      ).toBeVisible({ timeout: 15_000 })
      await expect(grace.getByText('Saved')).toBeVisible({ timeout: 15_000 })
      const replaced = await run(
        tokens.writes,
        'replace',
        document,
        '--old',
        'step-1 and write down',
        '--new',
        'step-1 and note',
      )
      expect(replaced.code).toBe(0)
      await expect(grace.getByText('Check the service named step-1 and note')).toBeVisible()
      await expect(grace.getByText(`Also here: ${writer} (agent)`)).toBeVisible()
      await accessible(grace)
      for (const each of [replaced.out, replaced.err]) expect(each).not.toContain(tokens.writes)
    },
  )

  await it.step('the history and the audit show the agent with its member', async () => {
    await press(grace.getByRole('button', { name: 'More actions' }))
    await press(grace.getByRole('menuitem', { name: 'History…' }))
    await expect(grace.getByRole('dialog').getByText('Grace Example (agent)').first()).toBeVisible()
    await grace.keyboard.press('Escape')
    await grace.goto('/admin/audit')
    await expect(grace.getByText(`through agent ${writer}`).first()).toBeVisible()
    await accessible(grace)
  })

  await it.step('a revoked token is refused at once, the other still works', async () => {
    await grace.goto('/tokens')
    await press(grace.getByRole('button', { name: `Revoke ${reader}` }))
    const dialog = grace.getByRole('dialog')
    await press(dialog.getByRole('button', { name: 'Revoke', exact: true }))
    await expect(grace.getByRole('button', { name: `Revoke ${reader}` })).toBeHidden()
    const refused = await run(tokens.reads, 'outline', document)
    expect(refused.err.trim()).toBe('The token is unknown or revoked: its member makes a new one.')
    expect((await run(tokens.writes, 'outline', document)).code).toBe(0)
  })
})

it('the tokens page in Italian, by keyboard', async ({ member }) => {
  const nina = await member('Nina Example')
  await press(nina.getByRole('button', { name: /Nina Example/ }))
  await nina.getByLabel(/Language|Lingua/).selectOption('it')
  await expect(nina.getByRole('button', { name: /^Notifiche/ })).toBeVisible()
  await nina.keyboard.press('Escape')
  await nina.goto('/tokens')
  await expect(
    nina.getByRole('heading', { level: 1, name: 'I tuoi token per agenti' }),
  ).toBeVisible()
  await press(nina.getByRole('button', { name: 'Crea un token' }))
  await expect(nina.getByRole('radio', { name: 'Solo lettura' })).toBeChecked()
  await accessible(nina)
})
