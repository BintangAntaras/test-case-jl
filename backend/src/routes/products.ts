import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import {
  BuySchema,
  CategoriesSchema,
  CreateProductSchema,
  ImportResultSchema,
  ListQuerySchema,
  ProductListSchema,
  ProductSchema,
  SkuParamsSchema,
  UpdateProductSchema,
} from '../schemas/products.ts'
import * as service from '../services/products.ts'

export const productRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    '/products/import',
    {
      preHandler: [app.requireAdmin],
      schema: {
        response: { 200: ImportResultSchema },
      },
    },
    async () => service.importFromDummyJson()
  )

  app.get(
    '/products',
    {
      schema: {
        querystring: ListQuerySchema,
        response: { 200: ProductListSchema },
      },
    },
    async (request) => service.list(request.query)
  )

  // Static path registered before '/products/:sku' is fine — Fastify routes
  // static segments ahead of parametric ones.
  app.get(
    '/products/categories',
    {
      schema: {
        response: { 200: CategoriesSchema },
      },
    },
    async () => service.categories()
  )

  app.get(
    '/products/:sku',
    {
      schema: {
        params: SkuParamsSchema,
        response: { 200: ProductSchema },
      },
    },
    async (request) => service.detail(request.params.sku)
  )

  // Simulate buying: any logged-in user. Records a stock-out adjustment.
  app.post(
    '/products/:sku/buy',
    {
      preHandler: [app.requireAuth],
      schema: {
        params: SkuParamsSchema,
        body: BuySchema,
        response: { 200: ProductSchema },
      },
    },
    async (request) => service.buy(request.params.sku, request.body.qty)
  )

  app.post(
    '/products',
    {
      preHandler: [app.requireAdmin],
      schema: {
        body: CreateProductSchema,
        response: { 201: ProductSchema },
      },
    },
    async (request, reply) => {
      const product = await service.create(request.body)
      return reply.status(201).send(product)
    }
  )

  app.put(
    '/products/:sku',
    {
      preHandler: [app.requireAdmin],
      schema: {
        params: SkuParamsSchema,
        body: UpdateProductSchema,
        response: { 200: ProductSchema },
      },
    },
    async (request) => service.update(request.params.sku, request.body)
  )

  app.delete(
    '/products/:sku',
    {
      preHandler: [app.requireAdmin],
      schema: {
        params: SkuParamsSchema,
      },
    },
    async (request, reply) => {
      await service.remove(request.params.sku)
      return reply.status(204).send()
    }
  )
}
