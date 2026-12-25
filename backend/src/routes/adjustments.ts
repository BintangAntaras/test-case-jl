import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import {
  AdjustmentListQuerySchema,
  AdjustmentListSchema,
  AdjustmentSchema,
  CreateAdjustmentSchema,
  IdParamsSchema,
  UpdateAdjustmentSchema,
} from '../schemas/adjustments.ts'
import * as service from '../services/adjustments.ts'

export const adjustmentRoutes: FastifyPluginAsyncTypebox = async (app) => {
  // Adjustments are an admin-only management feature.
  app.addHook('preHandler', app.requireAdmin)

  app.get(
    '/adjustments',
    {
      schema: {
        querystring: AdjustmentListQuerySchema,
        response: { 200: AdjustmentListSchema },
      },
    },
    async (request) => service.list(request.query)
  )

  app.get(
    '/adjustments/:id',
    {
      schema: {
        params: IdParamsSchema,
        response: { 200: AdjustmentSchema },
      },
    },
    async (request) => service.detail(request.params.id)
  )

  app.post(
    '/adjustments',
    {
      schema: {
        body: CreateAdjustmentSchema,
        response: { 201: AdjustmentSchema },
      },
    },
    async (request, reply) => {
      const adjustment = await service.create(request.body, request.user.sub)
      return reply.status(201).send(adjustment)
    }
  )

  app.put(
    '/adjustments/:id',
    {
      schema: {
        params: IdParamsSchema,
        body: UpdateAdjustmentSchema,
        response: { 200: AdjustmentSchema },
      },
    },
    async (request) =>
      service.update(request.params.id, request.body, request.user.sub)
  )

  app.delete(
    '/adjustments/:id',
    {
      schema: {
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await service.remove(request.params.id, request.user.sub)
      return reply.status(204).send()
    }
  )
}
