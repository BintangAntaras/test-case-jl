import { fetchAllProducts } from '../clients/dummyjson.ts'
import { Conflict, NotFound, Unprocessable } from '../errors.ts'
import * as adjustmentsRepo from '../repositories/adjustments.ts'
import * as repo from '../repositories/products.ts'
import type {
  CreateProduct,
  ListQuery,
  UpdateProduct,
} from '../schemas/products.ts'

export async function list({ limit, cursor, category, search }: ListQuery) {
  return repo.list(limit, cursor, category, search)
}

export function categories() {
  return repo.listCategories()
}

export async function detail(sku: string) {
  const product = await repo.findBySku(sku)
  if (!product) throw NotFound(`Product '${sku}' not found`)
  return product
}

export async function create(data: CreateProduct, actorId: number) {
  const product = await repo.create(data, actorId)
  if (!product) throw Conflict(`Product '${data.sku}' already exists`)
  return product
}

export async function update(sku: string, data: UpdateProduct, actorId: number) {
  const product = await repo.update(sku, data, actorId)
  if (!product) throw NotFound(`Product '${sku}' not found`)
  return product
}

export async function remove(sku: string, actorId: number) {
  const deleted = await repo.remove(sku, actorId)
  if (!deleted) throw NotFound(`Product '${sku}' not found`)
}

// A purchase is recorded as a stock-out adjustment (qty = -qty). This reuses the
// FOR UPDATE stock check, so you can never buy more than is in stock, even under
// concurrent purchases. Returns the product with its updated stock.
export async function buy(sku: string, qty: number, actorId: number) {
  const result = await adjustmentsRepo.create(sku, -qty, actorId)
  if (!result.ok) {
    if (result.reason === 'product_not_found') {
      throw NotFound(`Product '${sku}' not found`)
    }
    throw Unprocessable(
      `Not enough stock to buy ${qty} of '${sku}' (available ${result.current})`
    )
  }
  return detail(sku)
}

export async function importFromDummyJson(actorId: number) {
  const rows = await fetchAllProducts()
  const imported = await repo.bulkInsertIgnore(rows, actorId)
  return { total: rows.length, imported, skipped: rows.length - imported }
}
