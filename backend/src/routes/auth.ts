import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import {
  AuthResponseSchema,
  CredentialsSchema,
  PublicUserSchema,
} from '../schemas/auth.ts'
import * as authService from '../services/auth.ts'

export const authRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    '/auth/register',
    {
      schema: {
        body: CredentialsSchema,
        response: { 201: AuthResponseSchema },
      },
    },
    async (request, reply) => {
      const user = await authService.register(request.body)
      const token = app.jwt.sign({
        sub: user.id,
        email: user.email,
        role: user.role,
      })
      return reply.status(201).send({ token, user })
    }
  )

  app.post(
    '/auth/login',
    {
      schema: {
        body: CredentialsSchema,
        response: { 200: AuthResponseSchema },
      },
    },
    async (request) => {
      const user = await authService.login(request.body)
      const token = app.jwt.sign({
        sub: user.id,
        email: user.email,
        role: user.role,
      })
      return { token, user }
    }
  )

  app.get(
    '/auth/me',
    {
      preHandler: [app.requireAuth],
      schema: {
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => ({
      id: request.user.sub,
      email: request.user.email,
      role: request.user.role,
    })
  )
}
