import { errorResponse } from '@homelab/contract/errors'
import type { FastifyInstance } from 'fastify'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { start } from './test/app.ts'

const item = z.object({ id: z.string() })
const responses = { 200: item, default: errorResponse }

describe('the response contract', () => {
  test('AC-NFR-016-1 a field the schema does not declare is not in the response', async () => {
    const { server } = await start()
    server.get('/api/test/item', { schema: { response: responses } }, () => ({
      id: 'a',
      secret: 'undeclared',
    }))
    const response = await server.inject('/api/test/item')
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ id: 'a' })
  })

  test('AC-NFR-016-1 a response of the wrong shape fails and is not sent', async () => {
    const { server } = await start()
    // The type provider already refuses this at compile time; a route typed without it shows the run-time check.
    const untyped: FastifyInstance = server
    untyped.get('/api/test/item', { schema: { response: responses } }, () => ({ id: 42 }))
    const response = await server.inject('/api/test/item')
    expect(response.statusCode).toBe(500)
    expect(response.json()).toMatchObject({ code: 'internal_error' })
    expect(response.json()).not.toHaveProperty('id')
  })

  test('AC-NFR-016-1 a status code without its own schema fails and is not sent', async () => {
    const { server } = await start()
    server.get('/api/test/item', { schema: { response: responses } }, async (_request, reply) =>
      reply.code(201).send({ id: 'a' }),
    )
    const response = await server.inject('/api/test/item')
    expect(response.statusCode).toBe(500)
    expect(response.body).not.toMatch(/"id"/)
  })

  test('AC-NFR-016-1 a route with no response schema is refused, so the server does not start', async () => {
    const { server } = await start()
    expect(() => server.get('/api/test/unchecked', () => ({ id: 'a' }))).toThrow(
      /\/test\/unchecked/,
    )
  })

  test('a route with no default error response is refused, so the server does not start', async () => {
    const { server } = await start()
    expect(() =>
      server.get('/api/test/no-default', { schema: { response: { 200: item } } }, () => ({
        id: 'a',
      })),
    ).toThrow(/default/)
  })

  test('a request that breaks its schema is refused with its violations', async () => {
    const { server } = await start()
    server.post(
      '/api/test/items',
      { schema: { body: z.object({ title: z.string().min(1) }), response: responses } },
      () => ({ id: 'a' }),
    )
    const response = await server.inject({
      method: 'POST',
      url: '/api/test/items',
      body: { title: '' },
    })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({
      status: 400,
      code: 'bad_request',
      violations: [{ path: 'body/title', code: 'too_small' }],
    })
  })
})

describe('the API description', () => {
  test('the OpenAPI document is built from the routes and their schemas', async () => {
    const { server } = await start()
    await server.ready()
    const document = server.swagger()
    expect(Object.keys(document.paths ?? {})).toContain('/health/ready')
  })

  test('a schema that JSON Schema cannot hold fails the build of the document', async () => {
    const { server } = await start()
    server.get(
      '/api/test/dated',
      { schema: { response: { 200: z.object({ at: z.date() }), default: errorResponse } } },
      () => ({ at: new Date() }),
    )
    await server.ready()
    expect(() => server.swagger()).toThrow()
  })
})
