import { fetchAllProducts } from '../clients/dummyjson.ts'
import { Conflict, NotFound } from '../errors.ts'
import * as repo from '../repositories/products.ts'
import type {
  CreateProduct,
  ListQuery,
  UpdateProduct,
} from '../schemas/products.ts'

export async function list({ page, limit }: ListQuery) {
  const offset = (page - 1) * limit
  const { items, total } = await repo.list(limit, offset)
  return { items, total, page, limit }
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

export async function importFromDummyJson() {
  const rows = await fetchAllProducts()
  const imported = await repo.bulkInsertIgnore(rows)
  return { total: rows.length, imported, skipped: rows.length - imported }
}
