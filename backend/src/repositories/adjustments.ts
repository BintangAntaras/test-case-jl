import type pgPromise from 'pg-promise'
import { db } from '../db.ts'
import type { Adjustment } from '../schemas/adjustments.ts'

type Tx = pgPromise.ITask<object>

// amount is calculated (price * qty), never stored. Excludes soft-deleted rows.
const selectAdjustment = `
  SELECT a.id::int AS id,
         a.sku,
         a.qty,
         (p.price * a.qty)::float8 AS amount,
         creator.email AS "createdBy",
         a.updated_at::text AS "updatedAt"
  FROM adjustment_transactions a
  JOIN products p ON p.sku = a.sku
  LEFT JOIN users creator ON creator.id = a.created_by
`

function findByIdTx(t: Tx, id: number) {
  return t.oneOrNone<Adjustment>(
    `${selectAdjustment} WHERE a.id = $(id) AND a.deleted_at IS NULL`,
    { id }
  )
}

export type WriteResult =
  | { ok: true; adjustment: Adjustment }
  | {
      ok: false
      reason: 'product_not_found' | 'adjustment_not_found' | 'insufficient_stock'
      current?: number
      resulting?: number
    }

export type DeleteResult =
  | { ok: true }
  | {
      ok: false
      reason: 'adjustment_not_found' | 'insufficient_stock'
      current?: number
      resulting?: number
    }

export async function list(
  limit: number,
  offset: number,
  sku?: string
): Promise<{ items: Adjustment[]; total: number }> {
  const conditions = ['a.deleted_at IS NULL']
  if (sku) conditions.push('a.sku = $(sku)')
  const where = `WHERE ${conditions.join(' AND ')}`
  const params = sku ? { limit, offset, sku } : { limit, offset }
  return db.task(async (t) => {
    const items = await t.any<Adjustment>(
      `${selectAdjustment} ${where}
       ORDER BY a.id DESC
       LIMIT $(limit) OFFSET $(offset)`,
      params
    )
    const { total } = await t.one<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM adjustment_transactions a ${where}`,
      sku ? { sku } : {}
    )
    return { items, total }
  })
}

export async function findById(id: number): Promise<Adjustment | null> {
  return db.oneOrNone<Adjustment>(
    `${selectAdjustment} WHERE a.id = $(id) AND a.deleted_at IS NULL`,
    { id }
  )
}

// Current stock of a product = sum of its non-deleted adjustments' qty.
function currentStock(t: Tx, sku: string) {
  return t
    .one<{ stock: number }>(
      `SELECT COALESCE(SUM(qty), 0)::int AS stock
       FROM adjustment_transactions WHERE sku = $(sku) AND deleted_at IS NULL`,
      { sku }
    )
    .then((r) => r.stock)
}

// Locks the product row FOR UPDATE so concurrent adjustments on the same SKU
// are serialized: the stock check and the write happen atomically.
export async function create(
  sku: string,
  qty: number,
  actorId: number
): Promise<WriteResult> {
  return db.tx(async (t) => {
    const product = await t.oneOrNone<{ sku: string }>(
      `SELECT sku FROM products
       WHERE sku = $(sku) AND deleted_at IS NULL FOR UPDATE`,
      { sku }
    )
    if (!product) return { ok: false, reason: 'product_not_found' }

    const stock = await currentStock(t, sku)
    const resulting = stock + qty
    if (resulting < 0) {
      return { ok: false, reason: 'insufficient_stock', current: stock, resulting }
    }

    const { id } = await t.one<{ id: number }>(
      `INSERT INTO adjustment_transactions (sku, qty, created_by, updated_by)
       VALUES ($(sku), $(qty), $(actorId), $(actorId)) RETURNING id::int AS id`,
      { sku, qty, actorId }
    )
    const adjustment = await findByIdTx(t, id)
    if (!adjustment) throw new Error('adjustment missing after insert')
    return { ok: true, adjustment }
  })
}

export async function update(
  id: number,
  qty: number,
  actorId: number
): Promise<WriteResult> {
  return db.tx(async (t) => {
    const owner = await t.oneOrNone<{ sku: string }>(
      'SELECT sku FROM adjustment_transactions WHERE id = $(id) AND deleted_at IS NULL',
      { id }
    )
    if (!owner) return { ok: false, reason: 'adjustment_not_found' }

    await t.one('SELECT 1 FROM products WHERE sku = $(sku) FOR UPDATE', {
      sku: owner.sku,
    })

    // Re-read under the product lock: the row may have changed or been deleted
    // by a transaction that committed before we acquired the lock.
    const existing = await t.oneOrNone<{ qty: number }>(
      'SELECT qty FROM adjustment_transactions WHERE id = $(id) AND deleted_at IS NULL',
      { id }
    )
    if (!existing) return { ok: false, reason: 'adjustment_not_found' }

    const stock = await currentStock(t, owner.sku)
    const resulting = stock - existing.qty + qty
    if (resulting < 0) {
      return { ok: false, reason: 'insufficient_stock', current: stock, resulting }
    }

    await t.none(
      `UPDATE adjustment_transactions
       SET qty = $(qty), updated_at = now(), updated_by = $(actorId)
       WHERE id = $(id)`,
      { qty, id, actorId }
    )
    const adjustment = await findByIdTx(t, id)
    if (!adjustment) throw new Error('adjustment missing after update')
    return { ok: true, adjustment }
  })
}

// Soft delete with the same stock check (removing a stock-in must not push the
// remaining stock below zero).
export async function remove(id: number, actorId: number): Promise<DeleteResult> {
  return db.tx(async (t) => {
    const owner = await t.oneOrNone<{ sku: string }>(
      'SELECT sku FROM adjustment_transactions WHERE id = $(id) AND deleted_at IS NULL',
      { id }
    )
    if (!owner) return { ok: false, reason: 'adjustment_not_found' }

    await t.one('SELECT 1 FROM products WHERE sku = $(sku) FOR UPDATE', {
      sku: owner.sku,
    })

    const existing = await t.oneOrNone<{ qty: number }>(
      'SELECT qty FROM adjustment_transactions WHERE id = $(id) AND deleted_at IS NULL',
      { id }
    )
    if (!existing) return { ok: false, reason: 'adjustment_not_found' }

    const stock = await currentStock(t, owner.sku)
    const resulting = stock - existing.qty
    if (resulting < 0) {
      return { ok: false, reason: 'insufficient_stock', current: stock, resulting }
    }

    await t.none(
      `UPDATE adjustment_transactions
       SET deleted_at = now(), deleted_by = $(actorId),
           updated_at = now(), updated_by = $(actorId)
       WHERE id = $(id)`,
      { id, actorId }
    )
    return { ok: true }
  })
}
