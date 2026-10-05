// The HTTP server: request IDs, logs, the one error shape, the release version (backend.md §3, §7).
import { randomUUID } from 'node:crypto'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import type { Config } from './config/config.ts'
import { registerHealth } from './health/health.ts'

interface AppOptions {
  readonly config: Config
  readonly release: string
  // Where log lines go; standard output when absent.
  readonly logStream?: { readonly write: (line: string) => void }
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

// The one error shape (interfaces.md, Errors): never a stack trace or an internal message.
const sendError = (request: FastifyRequest, reply: FastifyReply, status: number) =>
  reply.code(status).send({
    status,
    code: codes[status] ?? (status < 500 ? 'request_error' : 'internal_error'),
    violations: [],
    requestId: request.id,
  })

export const buildApp = ({ config, release, logStream }: AppOptions): FastifyInstance => {
  const app = Fastify({
    logger: {
      level: config.logLevel,
      ...(logStream === undefined ? {} : { stream: logStream }),
      // Belt and braces: Fastify's request serializer logs no headers today (NFR-014).
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    },
    genReqId: () => randomUUID(),
    requestIdHeader: false,
  })

  app.addHook('onSend', (request, reply, payload, done) => {
    reply.header('x-request-id', request.id)
    reply.header('x-release', release)
    done(null, payload)
  })

  app.setErrorHandler((error: { readonly statusCode?: number }, request, reply) => {
    const status =
      error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 500
    if (status >= 500) request.log.error({ err: error }, 'request failed')
    else request.log.info({ err: error }, 'request refused')
    return sendError(request, reply, status)
  })

  app.setNotFoundHandler((request, reply) => sendError(request, reply, 404))

  registerHealth(app, config)
  return app
}
