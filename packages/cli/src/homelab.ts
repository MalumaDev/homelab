// The command-line client for agents with a shell (FR-G-20, decision-30): one file the system serves, of its own
// release, a thin adapter over the agent's routes, as the MCP server is. Short text by default, `--json` for
// scripts; a refusal one line, in the same words as the MCP server's (`refusalWords`). The token is read only from
// `HOMELAB_TOKEN` and never printed, written or put in an error.
import { parseArgs } from 'node:util'
import {
  agentComments,
  agentDocument,
  agentResults,
  markedComments,
  markedDocument,
  markedResults,
  refusalWords,
  type OutlineEntry,
} from '@homelab/contract/agents'
import { collections, document, documents } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import { z } from 'zod'

// Written by the system as it serves this file: its release and its address.
const release = '__HOMELAB_RELEASE__'
const served = '__HOMELAB_URL__'

const usage = `Usage: node homelab.mjs <command> [options]   (HOMELAB_TOKEN holds the token)
  collections                                  the collections you may read
  documents --collection ID | --parent ID      the documents at the top of a collection, or under a document
  search WORDS [--limit N] [--from N]          passages holding the words, ten at a time
  outline ID                                   a document's headings, with their section identifiers
  read ID [--section SECTION]                  a document, or one section, as markdown
  comments ID                                  a document's comment threads
  replace ID --old TEXT --new TEXT             one passage, found exactly once, replaced
  replace ID --section SECTION --markdown TEXT one section replaced
  append ID --markdown TEXT                    markdown added at the end
  create --title TITLE --collection ID | --parent ID
  comment ID --text TEXT [--thread ID]
A TEXT of - is read from standard input. --json prints the answer as it comes.`

class Refused extends Error {}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    collection: { type: 'string' },
    parent: { type: 'string' },
    limit: { type: 'string' },
    from: { type: 'string' },
    section: { type: 'string' },
    old: { type: 'string' },
    new: { type: 'string' },
    markdown: { type: 'string' },
    title: { type: 'string' },
    text: { type: 'string' },
    thread: { type: 'string' },
    json: { type: 'boolean' },
    help: { type: 'boolean' },
  },
})

const stdin = async (): Promise<string> => {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) chunks.push(Buffer.from(String(chunk)))
  return Buffer.concat(chunks).toString('utf8')
}
const text = async (value: string | undefined): Promise<string | undefined> =>
  value === '-' ? stdin() : value

const query = (asked: Readonly<Record<string, string | undefined>>): string =>
  new URLSearchParams(
    Object.entries(asked).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])),
  ).toString()

const token = process.env['HOMELAB_TOKEN'] ?? ''
const base = (process.env['HOMELAB_URL'] ?? served).replace(/\/$/, '')

// One request to the system, with the token; refused when the system is of another release (NFR-044).
const call = async (
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: object,
  section?: string,
): Promise<unknown> => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      'user-agent': `homelab-cli/${release}`,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => {
    throw new Refused(`The system at ${base} cannot be reached.`)
  })
  const theirs = response.headers.get('x-release')
  if (theirs !== null && theirs !== release)
    throw new Refused(
      `This client is of release ${release}, the system of ${theirs}: download it again from ${base}/agents/homelab.mjs.`,
    )
  const answer: unknown = response.status === 204 ? null : await response.json()
  if (response.ok) return answer
  const error = errorResponse.parse(answer)
  if (error.code !== 'no-such-section' || section === undefined || path.includes('?'))
    throw new Refused(refusalWords(error, section))
  const now = agentDocument.parse(await call('GET', `${path}?outline=true`))
  throw new Refused(`${refusalWords(error, section)}\n${outlineText(now.outline ?? [])}`)
}

const outlineText = (outline: readonly Readonly<OutlineEntry>[]): string =>
  outline.map((each) => `${'  '.repeat(each.level - 1)}${each.title}  [${each.id}]`).join('\n')

const documentText = (answer: z.infer<typeof agentDocument>): string =>
  [answer.note, answer.markdown ?? outlineText(answer.outline ?? [])]
    .filter((each) => each !== null && each !== '')
    .join('\n\n')

const where = (): string => {
  if (values.parent !== undefined) return `/api/documents/${values.parent}/documents`
  if (values.collection !== undefined) return `/api/collections/${values.collection}/documents`
  throw new Refused('Name a --collection or a --parent.')
}

// The answer as it comes with `--json`, else as short text.
const asJson = (answer: unknown, shown: () => string): string =>
  values.json === true ? JSON.stringify(answer) : shown()

// Each command: its request, and its answer as short text.
const run = async (command: string | undefined, id: string | undefined): Promise<string> => {
  const at = `/api/agent/documents/${id ?? ''}`
  switch (command) {
    case 'collections': {
      const answer = collections.parse(await call('GET', '/api/collections'))
      return asJson(answer, () =>
        answer.collections.map((each) => `${each.id}  ${each.name}`).join('\n'),
      )
    }
    case 'documents': {
      const answer = documents.parse(await call('GET', where()))
      return asJson(answer, () =>
        answer.documents.map((each) => `${each.id}  ${each.title}`).join('\n'),
      )
    }
    case 'search': {
      const words = positionals.slice(1).join(' ')
      const answer = markedResults(
        agentResults.parse(
          await call(
            'GET',
            `/api/agent/search?${query({ words, limit: values.limit, from: values.from })}`,
          ),
        ),
      )
      return asJson(answer, () =>
        [
          ...answer.results.map(
            (each) => `${each.id}  ${each.title} (${each.collection})\n  ${each.passage}`,
          ),
          ...(answer.next === null ? [] : [`More: --from ${String(answer.next)}`]),
        ].join('\n'),
      )
    }
    case 'outline':
    case 'read': {
      const answer = markedDocument(
        agentDocument.parse(
          await call(
            'GET',
            `${at}?${query({ outline: command === 'outline' ? 'true' : undefined, section: values.section })}`,
          ),
        ),
      )
      return asJson(answer, () => documentText(answer))
    }
    case 'comments': {
      const answer = markedComments(agentComments.parse(await call('GET', `${at}/comments`)))
      return asJson(answer, () =>
        answer.threads
          .map((thread) =>
            [
              `[${thread.id}]${thread.resolved ? ' resolved' : ''}${thread.quote === null ? '' : ` on "${thread.quote}"`}`,
              ...thread.comments.map(
                (each) =>
                  `  ${each.author}${each.agent === null ? '' : ` (through ${each.agent})`}:\n${each.text ?? '(deleted)'}`,
              ),
            ].join('\n'),
          )
          .join('\n'),
      )
    }
    case 'replace':
    case 'append': {
      const body =
        command === 'append'
          ? { append: await text(values.markdown) }
          : values.section === undefined
            ? { old: await text(values.old), new: (await text(values.new)) ?? '' }
            : { section: values.section, markdown: (await text(values.markdown)) ?? '' }
      const answer = agentDocument.parse(await call('PUT', at, body, values.section))
      return asJson(answer, () => `Changed. Its outline now:\n${outlineText(answer.outline ?? [])}`)
    }
    case 'create': {
      const answer = document.parse(await call('POST', where(), { title: values.title }))
      return asJson(answer, () => `Created ${answer.id}`)
    }
    case 'comment': {
      const answer = await call('POST', `${at}/comments`, {
        text: await text(values.text),
        ...(values.thread === undefined ? {} : { thread: values.thread }),
      })
      return asJson(answer, () => 'Commented.')
    }
    case undefined:
    default:
      return usage
  }
}

try {
  if (values.help === true || positionals.length === 0) console.log(usage)
  else if (token === '')
    throw new Refused(
      'HOMELAB_TOKEN is not set: its member makes a token in homelab and sets it there.',
    )
  else console.log(await run(positionals[0], positionals[1]))
} catch (error) {
  console.error(error instanceof Refused ? error.message : 'The answer was not understood.')
  process.exitCode = 1
}
