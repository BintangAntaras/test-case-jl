import { type Static, Type } from 'typebox'

// `type: ['string', 'null']` (not anyOf) so ajv's coerceTypes does not turn an
// explicit null into "" when validating the request body.
const NullableString = Type.Unsafe<string | null>({ type: ['string', 'null'] })

export const ProductSchema = Type.Object({
  sku: Type.String(),
  title: Type.String(),
  image: Type.String(),
  price: Type.Number(),
  description: NullableString,
  category: NullableString,
  stock: Type.Integer(),
})
export type Product = Static<typeof ProductSchema>

export const CreateProductSchema = Type.Object({
  sku: Type.String({ minLength: 1 }),
  title: Type.String({ minLength: 1 }),
  image: Type.String({ minLength: 1 }),
  price: Type.Number({ minimum: 0 }),
  description: Type.Optional(NullableString),
  category: Type.Optional(NullableString),
})
export type CreateProduct = Static<typeof CreateProductSchema>

export const UpdateProductSchema = Type.Object({
  title: Type.String({ minLength: 1 }),
  image: Type.String({ minLength: 1 }),
  price: Type.Number({ minimum: 0 }),
  description: Type.Optional(NullableString),
  category: Type.Optional(NullableString),
})
export type UpdateProduct = Static<typeof UpdateProductSchema>

export const SkuParamsSchema = Type.Object({
  sku: Type.String(),
})

export const ListQuerySchema = Type.Object({
  limit: Type.Integer({ minimum: 1, maximum: 100, default: 8 }),
  // Keyset cursor: the sku of the last item from the previous page.
  cursor: Type.Optional(Type.String({ minLength: 1 })),
  category: Type.Optional(Type.String({ minLength: 1 })),
  search: Type.Optional(Type.String({ minLength: 1 })),
})
export type ListQuery = Static<typeof ListQuerySchema>

export const CategoriesSchema = Type.Array(Type.String())

export const ProductListSchema = Type.Object({
  items: Type.Array(ProductSchema),
  total: Type.Integer(),
  // Pass this back as `cursor` to fetch the next page; null means no more.
  nextCursor: NullableString,
})

export const ImportResultSchema = Type.Object({
  total: Type.Integer(),
  imported: Type.Integer(),
  skipped: Type.Integer(),
})

export const BuySchema = Type.Object({
  qty: Type.Integer({ minimum: 1 }),
})
