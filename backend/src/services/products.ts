import { fetchAllProducts } from '../clients/dummyjson.ts'
import { Conflict, NotFound, Unprocessable } from '../errors.ts'
import * as adjustmentsRepo from '../repositories/adjustments.ts'
import * as repo from '../repositories/products.ts'
import type {
  CreateProduct,
  ListQuery,
  UpdateProduct,
} from '../schemas/products.ts'

export async function list({ page, limit, category }: ListQuery) {
  const offset = (page - 1) * limit
  const { items, total } = await repo.list(limit, offset, category)
  return { items, total, page, limit }
}

export function categories() {
  return repo.listCategories()
}

export async function detail(sku: string) {
  const product = await repo.findBySku(sku)
  if (!product) throw NotFound(`Product '${sku}' not found`)
  return product
}

export async function create(data: CreateProduct) {
  const product = await repo.create(data)
  if (!product) throw Conflict(`Product '${data.sku}' already exists`)
  return product
}

export async function update(sku: string, data: UpdateProduct) {
  const product = await repo.update(sku, data)
  if (!product) throw NotFound(`Product '${sku}' not found`)
  return product
}

export async function remove(sku: string) {
  const deleted = await repo.remove(sku)
  if (!deleted) throw NotFound(`Product '${sku}' not found`)
}

// A purchase is recorded as a stock-out adjustment (qty = -qty). This reuses the
// FOR UPDATE stock check, so you can never buy more than is in stock, even under
// concurrent purchases. Returns the product with its updated stock.
export async function buy(sku: string, qty: number) {
  const result = await adjustmentsRepo.create(sku, -qty)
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

export async function importFromDummyJson() {
  const rows = await fetchAllProducts()
  const imported = await repo.bulkInsertIgnore(rows)
  return { total: rows.length, imported, skipped: rows.length - imported }
}
