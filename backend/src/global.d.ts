import '@fastify/jwt'
import type { FastifyReply, FastifyRequest } from 'fastify'

interface TokenPayload {
  sub: number
  email: string
  role: 'admin' | 'user'
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: TokenPayload
    user: TokenPayload
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}
