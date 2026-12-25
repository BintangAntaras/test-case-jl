import { BadRequest, NotFound, Unprocessable } from '../errors.ts'
import * as repo from '../repositories/adjustments.ts'
import type {
  AdjustmentListQuery,
  CreateAdjustment,
  UpdateAdjustment,
} from '../schemas/adjustments.ts'

function assertQty(qty: number) {
  if (qty === 0) throw BadRequest('qty must not be 0')
}

export async function list({ page, limit, sku }: AdjustmentListQuery) {
  const offset = (page - 1) * limit
  const { items, total } = await repo.list(limit, offset, sku)
  return { items, total, page, limit }
}

export async function detail(id: number) {
  const adjustment = await repo.findById(id)
  if (!adjustment) throw NotFound(`Adjustment ${id} not found`)
  return adjustment
}

export async function create({ sku, qty }: CreateAdjustment, actorId: number) {
  assertQty(qty)
  const result = await repo.create(sku, qty, actorId)
  if (!result.ok) {
    if (result.reason === 'product_not_found') {
      throw NotFound(`Product '${sku}' not found`)
    }
    throw Unprocessable(
      `Stock for '${sku}' cannot go below 0 (current ${result.current}, resulting ${result.resulting})`
    )
  }
  return result.adjustment
}

export async function update(
  id: number,
  { qty }: UpdateAdjustment,
  actorId: number
) {
  assertQty(qty)
  const result = await repo.update(id, qty, actorId)
  if (!result.ok) {
    if (result.reason === 'adjustment_not_found') {
      throw NotFound(`Adjustment ${id} not found`)
    }
    throw Unprocessable(
      `Stock cannot go below 0 (current ${result.current}, resulting ${result.resulting})`
    )
  }
  return result.adjustment
}

export async function remove(id: number, actorId: number) {
  const result = await repo.remove(id, actorId)
  if (!result.ok) {
    if (result.reason === 'adjustment_not_found') {
      throw NotFound(`Adjustment ${id} not found`)
    }
    throw Unprocessable(
      `Deleting adjustment ${id} would drop stock below 0 (current ${result.current}, resulting ${result.resulting})`
    )
  }
}
