import cors from '@fastify/cors'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import Fastify, { type FastifyError } from 'fastify'
import { config } from './env.ts'
import { adjustmentRoutes } from './routes/adjustments.ts'
import { productRoutes } from './routes/products.ts'
import { rootRoutes } from './routes/root.ts'

export function buildApp() {
  const app = Fastify({ logger: true }).withTypeProvider<TypeBoxTypeProvider>()

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500
    if (statusCode >= 500) request.log.error(error)
    reply.status(statusCode).send({ error: error.message })
  })

  app.register(cors, {
    origin: config.corsOrigin,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
  })

  app.register(rootRoutes)
  app.register(productRoutes)
  app.register(adjustmentRoutes)

  return app
}
