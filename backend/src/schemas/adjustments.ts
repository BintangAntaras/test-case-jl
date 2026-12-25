import { type Static, Type } from 'typebox'

const NullableString = Type.Unsafe<string | null>({ type: ['string', 'null'] })

export const AdjustmentSchema = Type.Object({
  id: Type.Integer(),
  sku: Type.String(),
  qty: Type.Integer(),
  amount: Type.Number(), // calculated: price * qty
  createdBy: NullableString, // email of the creator (null if unknown)
  createdAt: Type.String(),
})
export type Adjustment = Static<typeof AdjustmentSchema>

export const CreateAdjustmentSchema = Type.Object({
  sku: Type.String({ minLength: 1 }),
  qty: Type.Integer(),
})
export type CreateAdjustment = Static<typeof CreateAdjustmentSchema>

export const UpdateAdjustmentSchema = Type.Object({
  qty: Type.Integer(),
})
export type UpdateAdjustment = Static<typeof UpdateAdjustmentSchema>

export const IdParamsSchema = Type.Object({
  id: Type.Integer({ minimum: 1 }),
})

export const AdjustmentListQuerySchema = Type.Object({
  page: Type.Integer({ minimum: 1, default: 1 }),
  limit: Type.Integer({ minimum: 1, maximum: 100, default: 10 }),
  sku: Type.Optional(Type.String()),
})
export type AdjustmentListQuery = Static<typeof AdjustmentListQuerySchema>

export const AdjustmentListSchema = Type.Object({
  items: Type.Array(AdjustmentSchema),
  total: Type.Integer(),
  page: Type.Integer(),
  limit: Type.Integer(),
})
