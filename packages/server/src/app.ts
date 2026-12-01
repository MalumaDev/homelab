// The HTTP server: request IDs, logs, the response contract, the one error shape, the release version
// (backend.md §3, §7; decision-15).
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import swagger from '@fastify/swagger'
import Fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify'
import {
  createJsonSchemaTransform,
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { errorResponse } from '@homelab/contract/errors'
import type { DB } from './storage/database-types.ts'
import { registerSearch } from './search/search.ts'
import { registerSearchIndex } from './search/search-index.ts'
import { backupSchedule } from './storage/backup.ts'
import { searchPool } from './search/search-pool.ts'
import type { Config } from './config/config.ts'
import { registerHealth } from './health/health.ts'
import { registerDocumentPermissions } from './access/document-permissions.ts'
import { registerInvitations } from './access/invitations.ts'
import { registerShares } from './access/shares.ts'
import { registerRoles } from './access/roles.ts'
import { registerContent } from './content/content.ts'
import { registerLifecycle } from './content/lifecycle.ts'
import { registerTags } from './content/tags.ts'
import { registerIcons } from './content/icons.ts'
import { registerSettings } from './admin/settings.ts'
import { registerAccounts } from './admin/accounts.ts'
import { registerAdminMembers } from './admin/admin-members.ts'
import { registerAdminCollections } from './admin/admin-collections.ts'
import { registerAppearance } from './admin/appearance.ts'
import { registerEmergency } from './admin/emergency.ts'
import { registerAuditRead } from './audit/audit-read.ts'
import { removeExpired } from './audit/audit.ts'
import { registerExportImport } from './content/export-import.ts'
import { registerHistory } from './content/history.ts'
import { registerComments } from './content/comments.ts'
import { registerLocks } from './content/locks.ts'
import { registerNotifications, type Channel } from './content/notifications.ts'
import { registerPeople } from './content/people.ts'
import { registerHome } from './content/home.ts'
import { registerAccessRequests } from './content/access-requests.ts'
import { registerSharingRequests } from './content/sharing-requests.ts'
import { registerRealtime } from './realtime/realtime.ts'
import { registerAttachments } from './content/attachments.ts'
import { registerExportHtml } from './content/export-html.ts'
import { registerTemplates } from './content/templates.ts'
import { registerBindings } from './git/bindings.ts'
import { registerCredentials } from './git/credentials.ts'
import { gitState as computersGit, gitStore, type GitState } from './git/git-store.ts'
import { registerTreeRecorder } from './git/tree-recorder.ts'
import { credentialsKey } from './git/sealed.ts'
import { registerSshHosts } from './git/ssh-hosts.ts'
import { scanHost, type Scan } from './git/ssh.ts'
import websocket from '@fastify/websocket'
import { registerTree } from './content/tree.ts'
import { authenticator, memberOf, registerIdentity } from './identity/identity.ts'
import { registerDesktop } from './identity/desktop.ts'
import { registerTokens } from './identity/tokens.ts'
import { registerAgents } from './agents/agents.ts'
import { registerCli } from './agents/cli.ts'
import { registerMcp } from './agents/mcp.ts'

interface AppOptions {
  readonly config: Config
  readonly release: string
  readonly db: Kysely<DB>
  // The clock; tests set it (testing.md §4).
  readonly now?: () => Date
  // Where log lines go; standard output when absent.
  readonly logStream?: { readonly write: (line: string) => void }
  // Ways of telling members besides the system's list (FR-E-11): none in the product; tests add one.
  readonly channels?: readonly Channel[]
  // How an SSH host's keys are read (FR-G-05): `ssh-keyscan` in the product; tests give a host's keys.
  readonly scanSsh?: Scan
  // Whether the computer's git can be used (FR-G-25): asked of it in the product; tests say.
  readonly gitState?: () => GitState | Promise<GitState>
}

const codes: Readonly<Record<number, string>> = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  405: 'method_not_allowed',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  429: 'too_many_requests',
}

// An error the handler answers with its status and the one error shape; the message stays in the logs.
// A refusal; `publicCode` replaces the status's own code where the client must tell cases apart.
class Refusal extends Error {
  readonly statusCode: number
  readonly publicCode: string | undefined
  readonly violations: readonly Violation[] | undefined

  constructor(
    message: string,
    statusCode: number,
    publicCode?: string,
    violations?: readonly Violation[],
  ) {
    super(message)
    this.statusCode = statusCode
    this.publicCode = publicCode
    this.violations = violations
  }
}

export const httpError = (
  statusCode: number,
  message: string,
  publicCode?: string,
  violations?: readonly Violation[],
): Refusal => new Refusal(message, statusCode, publicCode, violations)

export interface Violation {
  readonly path: string
  readonly code: string
  readonly limit?: number
  readonly measured?: number
  readonly value?: string
}

// The bound a too long or too short value broke, as Zod reports it.
const limitOf = (params: unknown): { limit: number } | Record<string, never> => {
  const bound: unknown =
    typeof params === 'object' && params !== null
      ? (Reflect.get(params, 'maximum') ?? Reflect.get(params, 'minimum'))
      : undefined
  return typeof bound === 'number' ? { limit: bound } : {}
}

// The one error shape (interfaces.md, Errors): never a stack trace or an internal message.
const sendError = (
  request: FastifyRequest,
  reply: FastifyReply,
  status: number,
  violations: readonly Violation[] = [],
  publicCode?: string,
) =>
  reply.code(status).send({
    status,
    code: publicCode ?? codes[status] ?? (status < 500 ? 'request_error' : 'internal_error'),
    violations,
    requestId: request.id,
  })

const violationsOf = (error: FastifyError): readonly Violation[] =>
  hasZodFastifySchemaValidationErrors(error)
    ? error.validation.map((issue) => ({
        path: `${error.validationContext ?? ''}${issue.instancePath}`,
        code: issue.keyword,
        ...limitOf(issue.params),
      }))
    : []

// The token of a share link's page or API address, hidden in the logs (NFR-014).
export const withoutTokens = (url: string): string =>
  url.replace(/^(\/s\/|\/api\/public\/shares\/)[^/?#]+/, '$1…')

export const buildApp = async ({
  config,
  release,
  db,
  logStream,
  now = () => new Date(),
  channels = [],
  scanSsh = scanHost,
  gitState = computersGit,
}: AppOptions) => {
  const app = Fastify({
    logger: {
      level: config.logLevel,
      ...(logStream === undefined ? {} : { stream: logStream }),
      // Belt and braces: Fastify's request serializer logs no headers today (NFR-014).
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      // A share link's token is its secret: its addresses are logged without it (NFR-014).
      serializers: {
        req: (request: Readonly<{ method: string; url: string }>) => ({
          method: request.method,
          url: withoutTokens(request.url),
        }),
      },
    },
    genReqId: () => randomUUID(),
    requestIdHeader: false,
    trustProxy: config.trustedProxies.length > 0 ? [...config.trustedProxies] : false,
  }).withTypeProvider<ZodTypeProvider>()

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // Fastify sends a status code without a schema unchecked, so every route declares a success or
  // redirect response and a `default` error response, or the server does not start (NFR-016,
  // decision-15).
  app.addHook('onRoute', (route) => {
    const declared = Object.keys(route.schema?.response ?? {})
    if (!declared.includes('default') || !declared.some((status) => /^[23]/.test(status))) {
      throw new Error(
        `${String(route.method)} ${route.url} must declare a success response and a default error response`,
      )
    }
  })

  await app.register(swagger, {
    openapi: { info: { title: 'homelab', version: release } },
    // The provider would turn a type JSON Schema cannot hold into `{}`; refuse it instead (decision-15).
    transform: createJsonSchemaTransform({ zodToJsonConfig: { unrepresentable: 'throw' } }),
  })

  await app.register(cookie)
  // Security headers on every answer (NFR-013, decision-22 point 5): scripts and styles only from here, no
  // plugins, no framing, no referrer; HSTS only where the product is served over HTTPS. The attachment routes
  // set their own, stricter policy.
  // Each answer's nonce for the styles the client adds (React Aria's, which it sets from the page's
  // `csp-nonce` meta element): made when the policy is written, put in the page by the page's handler.
  const nonces = new WeakMap<object, string>()
  const nonceOf = (response: object): string => {
    const known = nonces.get(response)
    if (known !== undefined) return known
    const made = randomBytes(16).toString('base64')
    nonces.set(response, made)
    return made
  }
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: [
          "'self'",
          (_request: unknown, response: object) => `'nonce-${nonceOf(response)}'`,
        ],
        styleSrcAttr: ["'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    referrerPolicy: { policy: 'no-referrer' },
    frameguard: { action: 'deny' },
    strictTransportSecurity: config.publicUrl.protocol === 'https:',
  })
  // Real-time editing's socket, on the same port (decision-10 point 2).
  await app.register(websocket)
  // Limits are set per route, where they apply (NFR-012).
  await app.register(rateLimit, { global: false })

  // In the desktop app, a request that does not name the local address is refused: a page elsewhere reaching it by
  // another name (DNS rebinding) never gets an answer; nor does one from a page of another origin, a read included
  // (FR-G-24, decision-31).
  if (config.desktop)
    app.addHook('onRequest', (request, _reply, done) => {
      const origin = request.headers.origin
      done(
        request.headers.host !== config.publicUrl.host
          ? httpError(403, 'request for another host refused')
          : origin !== undefined && origin !== config.publicUrl.origin
            ? httpError(403, 'request from another origin refused')
            : undefined,
      )
    })
  // Local mode: one person, what only a team needs refused, what the installation offers told (FR-G-23).
  registerDesktop(app, config, db, authenticator(db, config, now), gitState, now)

  // Cross-site request forgery: a state-changing request from another site is refused, by Fetch
  // Metadata or, where a browser sends none, by Origin (NFR-011, decision-5 point 3). A request with
  // neither comes from no browser, so it carries no cookie a page could abuse.
  app.addHook('onRequest', (request, _reply, done) => {
    const site = request.headers['sec-fetch-site']
    const origin = request.headers.origin
    const crossSite =
      site === undefined
        ? origin !== undefined && origin !== config.publicUrl.origin
        : site !== 'same-origin' && site !== 'none'
    const changes = !['GET', 'HEAD', 'OPTIONS'].includes(request.method)
    done(changes && crossSite ? httpError(403, 'cross-site request refused') : undefined)
  })

  // Behind a trusted proxy, plain HTTP goes to the public HTTPS address; monitors keep plain health
  // checks (NFR-010, decision-8). With no trusted proxy the original scheme is unknown, so nothing moves.
  app.addHook('onRequest', async (request, reply) => {
    if (
      config.publicUrl.protocol === 'https:' &&
      config.trustedProxies.length > 0 &&
      request.protocol === 'http' &&
      !request.url.startsWith('/health/')
    ) {
      return reply.redirect(new URL(request.url, config.publicUrl).href, 301)
    }
    return undefined
  })

  // A page asked with no session leads to sign-in (AC-A-01-1); the API answers 401 instead. A share link's
  // page opens without one (FR-A-16), and so do the one shown once signed out (FR-G-19), the sign-in page
  // and the first-start one (FR-A-02, FR-A-23); the command-line client and its skill file too (FR-G-20).
  app.addHook('onRequest', async (request, reply) => {
    const free =
      ['/api/', '/auth/', '/health/', '/assets/', '/emoji/', '/s/', '/agents/'].some((prefix) =>
        request.url.startsWith(prefix),
      ) || ['/signed-out', '/sign-in', '/setup'].includes(request.url.split('?')[0] ?? '')
    if (request.method !== 'GET' || free) return undefined
    if ((await memberOf(db, config, request, now)) !== undefined) return undefined
    // Straight to the provider when it is the only way; else the page that offers the ways in (FR-A-02).
    const page = config.oidc !== undefined && !config.localAccounts ? '/auth/login' : '/sign-in'
    return reply.redirect(`${page}?returnTo=${encodeURIComponent(request.url)}`)
  })

  app.addHook('onSend', (request, reply, payload, done) => {
    reply.header('x-request-id', request.id)
    reply.header('x-release', release)
    done(null, payload)
  })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status =
      error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 500
    if (status >= 500) request.log.error({ err: error }, 'request failed')
    else request.log.info({ err: error }, 'request refused')
    const publicCode: unknown = Reflect.get(error, 'publicCode')
    return sendError(
      request,
      reply,
      status,
      error instanceof Refusal && error.violations !== undefined
        ? error.violations
        : violationsOf(error),
      typeof publicCode === 'string' ? publicCode : undefined,
    )
  })

  // The client: its built files, and its page for every address that is not the API's (decision-10
  // point 4). Fastify's own static routes are off, so that every route keeps its response schema.
  await app.register(fastifyStatic, { root: config.clientDir, serve: false })
  app.get(
    '/assets/*',
    {
      schema: {
        params: z.object({ '*': z.string() }),
        response: { 200: z.unknown().describe('A file of the client'), default: errorResponse },
      },
    },
    // Built file names carry their content's hash, so they never change.
    async (request, reply) =>
      reply.sendFile(`assets/${request.params['*']}`, { immutable: true, maxAge: '365d' }),
  )

  // Twemoji's drawings, named by their code points (decision-20); a release's files do not change.
  app.get(
    '/emoji/:name',
    {
      schema: {
        params: z.object({ name: z.string().regex(/^[0-9a-f]+(-[0-9a-f]+)*\.svg$/) }),
        response: { 200: z.unknown().describe('A Twemoji drawing'), default: errorResponse },
      },
    },
    async (request, reply) => reply.sendFile(`emoji/${request.params.name}`, { maxAge: '7d' }),
  )

  app.setNotFoundHandler(async (request, reply) => {
    const api = ['/api/', '/auth/', '/health/', '/assets/', '/emoji/'].some((prefix) =>
      request.url.startsWith(prefix),
    )
    if (request.method !== 'GET' || api) return sendError(request, reply, 404)
    const page = await readFile(join(config.clientDir, 'index.html'), 'utf8')
    return reply
      .header('cache-control', 'no-cache')
      .type('text/html; charset=utf-8')
      .send(
        page.replace('<head>', `<head><meta property="csp-nonce" nonce="${nonceOf(reply.raw)}" />`),
      )
  })

  registerHealth(app, config, db)
  // Git collections' repositories, one per collection in the data directory (decision-25), their trees and
  // versions committed.
  const git = gitStore({
    root: join(config.dataDir, 'repositories'),
    committer: config.gitCommitter,
  })
  // Backups on the schedule set (NFR-031): looked for each minute and at start, made when the newest is as old.
  const backup = backupSchedule(
    {
      db,
      git,
      dataDir: config.dataDir,
      backupDir: config.backupDir,
      keep: config.backupKeep,
      release,
      now,
    },
    config.backupHours,
  )
  const backupDue = () => {
    void backup().catch((error: unknown) => {
      app.log.error({ err: error }, 'the backup was not made')
    })
  }
  const backups = setInterval(backupDue, 60_000)
  backups.unref()
  app.addHook('onReady', (done) => {
    backupDue()
    done()
  })
  app.addHook('onClose', (_instance, done) => {
    clearInterval(backups)
    done()
  })
  const gitDocuments = registerTreeRecorder(
    app,
    db,
    git,
    authenticator(db, config, now),
    (id) => live(id),
    join(config.dataDir, 'attachments'),
    async (...args) => mergeInto(...args),
    now,
    async (...args) => versionNow(...args),
    new URL(config.publicUrl).origin,
  )
  // What reads a document as it is now, for the routes below that copy or draw one; and merges into it.
  const notifier = registerNotifications(
    app,
    db,
    authenticator(db, config, now),
    config.adminGroup,
    now,
    channels,
  )
  registerIdentity(app, config, db, now, notifier)
  registerPeople(app, db, authenticator(db, config, now), config.adminGroup)
  registerTokens(app, db, authenticator(db, config, now), now)
  const { live, mergeInto, versionNow, restore, tell, change } = registerRealtime(
    app,
    db,
    authenticator(db, config, now),
    config,
    now,
    gitDocuments,
    notifier.versioned,
  )
  const viewed = registerHome(app, db, authenticator(db, config, now), now)
  registerContent(app, db, authenticator(db, config, now), now, live, git, viewed, gitState)
  registerTree(app, db, authenticator(db, config, now), now, live)
  registerTemplates(app, db, authenticator(db, config, now), now)
  registerLifecycle(app, db, authenticator(db, config, now), now)
  registerTags(app, db, authenticator(db, config, now), now)
  registerIcons(app, db, authenticator(db, config, now), now)
  registerSettings(app, db, authenticator(db, config, now), config.importLimit, now)
  registerAdminMembers(app, db, authenticator(db, config, now), config.adminGroup, now)
  if (config.localAccounts) registerAccounts(app, db, authenticator(db, config, now), now)
  registerAdminCollections(app, db, authenticator(db, config, now))
  // After the attachments, whose octet-stream parser the logo's upload uses.
  registerAppearance(app, db, authenticator(db, config, now), config.dataDir, now)
  registerAuditRead(app, db, authenticator(db, config, now), now)
  // The audit's entries older than the retention removed at start and once a day (FR-D-10, AC-D-10-2).
  const expire = () => {
    void removeExpired(db, config.auditRetentionDays, now).catch((error: unknown) => {
      app.log.error({ err: error }, 'the audit’s expired entries were not removed')
    })
  }
  const daily = setInterval(expire, 24 * 60 * 60_000)
  daily.unref()
  app.addHook('onReady', (done) => {
    expire()
    done()
  })
  app.addHook('onClose', (_instance, done) => {
    clearInterval(daily)
    done()
  })
  registerExportImport(app, db, authenticator(db, config, now), config, now, git)
  registerHistory(app, db, authenticator(db, config, now), restore)
  const commentsChanged = (documentId: string) => {
    tell(documentId, { type: 'comments' })
  }
  registerComments(app, db, authenticator(db, config, now), now, commentsChanged, notifier)
  registerLocks(app, db, authenticator(db, config, now), now, notifier)
  registerAttachments(app, db, authenticator(db, config, now), config, now)
  registerSearchIndex(app, db)
  const search = searchPool(join(config.dataDir, 'homelab.db'), config.searchWorkers)
  app.addHook('onClose', async () => search.close())
  registerSearch(app, search.find, authenticator(db, config, now))
  registerAgents(
    app,
    db,
    authenticator(db, config, now),
    live,
    change,
    notifier,
    commentsChanged,
    now,
    search.find,
  )
  registerMcp(app, authenticator(db, config, now), release)
  registerCli(app, config.agentsDir, config.publicUrl.origin, release)
  registerExportHtml(app, db, authenticator(db, config, now), config, now, live)
  const accessChanged = registerAccessRequests(
    app,
    db,
    authenticator(db, config, now),
    config.adminGroup,
    now,
    notifier,
  )
  registerEmergency(app, db, authenticator(db, config, now), notifier, config.emergencyMinutes, now)
  registerSharingRequests(app, db, authenticator(db, config, now), config.adminGroup, now, notifier)
  registerRoles(app, db, authenticator(db, config, now), now, accessChanged)
  const sealing = await credentialsKey(config.dataDir)
  registerCredentials(app, db, authenticator(db, config, now), sealing, now)
  await registerSshHosts(app, db, authenticator(db, config, now), config.dataDir, scanSsh, now)
  registerBindings(
    app,
    db,
    authenticator(db, config, now),
    git,
    gitDocuments,
    sealing,
    config.dataDir,
    now,
  )
  registerDocumentPermissions(app, db, authenticator(db, config, now), now, accessChanged)
  registerInvitations(app, db, authenticator(db, config, now), now, accessChanged)
  registerShares(app, db, authenticator(db, config, now), config, now, live)
  return app
}

export type App = Awaited<ReturnType<typeof buildApp>>

declare module 'fastify' {
  interface FastifyContextConfig {
    // A route agents may call with a personal token; every other refuses one (decision-7, FR-G-10).
    agents?: boolean
    // The MCP server's endpoint: every call a POST, a read-only token's included; each tool's own request to the
    // routes above is what is checked and counted (decision-7).
    mcp?: boolean
  }
}
