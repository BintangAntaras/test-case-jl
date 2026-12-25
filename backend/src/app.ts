import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import Fastify, {
  type FastifyError,
  type FastifyRequest,
} from 'fastify'
import { config } from './env.ts'
import { HttpError } from './errors.ts'
import { adjustmentRoutes } from './routes/adjustments.ts'
import { authRoutes } from './routes/auth.ts'
import { productRoutes } from './routes/products.ts'
import { rootRoutes } from './routes/root.ts'

export function buildApp() {
  const app = Fastify({ logger: true }).withTypeProvider<TypeBoxTypeProvider>()

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500
    if (statusCode >= 500) {
      // Log the real error but never expose internal details to the client.
      request.log.error(error)
      reply.status(statusCode).send({ error: 'Internal Server Error' })
      return
    }
    reply.status(statusCode).send({ error: error.message })
  })

  app.register(cors, {
    origin: config.corsOrigin,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
  })

  app.register(jwt, { secret: config.jwtSecret })

  // Verifies a valid Bearer token; throws 401 otherwise.
  app.decorate('requireAuth', async (request: FastifyRequest) => {
    try {
      await request.jwtVerify()
    } catch {
      throw new HttpError(401, 'Unauthorized')
    }
  })

  // requireAuth + the caller must be an admin.
  app.decorate('requireAdmin', async (request: FastifyRequest) => {
    try {
      await request.jwtVerify()
    } catch {
      throw new HttpError(401, 'Unauthorized')
    }
    if (request.user.role !== 'admin') {
      throw new HttpError(403, 'Admin access required')
    }
  })

  app.register(rootRoutes)
  app.register(authRoutes)
  app.register(productRoutes)
  app.register(adjustmentRoutes)

  return app
}
