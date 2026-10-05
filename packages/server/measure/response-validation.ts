// Measures what validating every response against its schema costs (decision-15, consequences).
// `pnpm --filter @homelab/server exec node measure/response-validation.ts`; results are in the S1 plan.
import Fastify from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { z } from 'zod'

const document = z.object({
  id: z.string(),
  title: z.string(),
  collectionId: z.string(),
  parentId: z.string().nullable(),
  tags: z.array(z.string()),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  children: z.array(z.object({ id: z.string(), title: z.string() })),
})
const payload = {
  id: 'd1',
  title: 'A document',
  collectionId: 'c1',
  parentId: null,
  tags: ['one', 'two'],
  createdAt: '2026-10-05T10:00:00Z',
  updatedAt: '2026-10-05T10:00:00Z',
  children: Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, title: `Child ${i}` })),
}
const REQUESTS = 5000

const measure = async (label: string, validated: boolean): Promise<void> => {
  const app = Fastify().withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  if (validated) app.setSerializerCompiler(serializerCompiler)
  app.get('/doc', validated ? { schema: { response: { 200: document } } } : {}, () => payload)
  await app.ready()
  for (let i = 0; i < 500; i++) await app.inject('/doc')
  const start = performance.now()
  for (let i = 0; i < REQUESTS; i++) await app.inject('/doc')
  const each = (performance.now() - start) / REQUESTS
  console.log(`${label.padEnd(24)} ${(each * 1000).toFixed(0)} µs per request`)
  await app.close()
}

await measure('without response schema', false)
await measure('with response schema', true)
await measure('without response schema', false)
await measure('with response schema', true)
