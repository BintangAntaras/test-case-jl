import type { ImportRow } from '../clients/dummyjson.ts'
import { db, pgp } from '../db.ts'
import type {
  CreateProduct,
  Product,
  UpdateProduct,
} from '../schemas/products.ts'

const importColumns = new pgp.helpers.ColumnSet(
  [
    'sku',
    'title',
    'image',
    'price',
    'description',
    'category',
    'created_by',
    'updated_by',
  ],
  { table: 'products' }
)

// price -> float8 so it serializes as a JSON number (NUMERIC comes back as text).
// stock is calculated as the sum of its (non-deleted) adjustments' qty.
const selectProduct = `
  SELECT p.sku,
         p.title,
         p.image,
         p.price::float8 AS price,
         p.description,
         p.category,
         COALESCE(SUM(a.qty), 0)::int AS stock
  FROM products p
  LEFT JOIN adjustment_transactions a
    ON a.sku = p.sku AND a.deleted_at IS NULL
`

// Keyset pagination: rows ordered by sku, returning items after `cursor`.
// O(1) per page (index range scan) regardless of depth, unlike OFFSET.
export async function list(
  limit: number,
  cursor?: string,
  category?: string,
  search?: string
): Promise<{ items: Product[]; total: number; nextCursor: string | null }> {
  // Filters apply to both the page and the total count; the cursor only to the page.
  const filters = ['p.deleted_at IS NULL']
  const params: Record<string, unknown> = { limit }
  if (category) {
    filters.push('p.category = $(category)')
    params.category = category
  }
  if (search) {
    filters.push('(p.title ILIKE $(search) OR p.sku ILIKE $(search))')
    params.search = `%${search}%`
  }

  const pageConditions = [...filters]
  if (cursor) {
    pageConditions.push('p.sku > $(cursor)')
    params.cursor = cursor
  }

  return db.task(async (t) => {
    const items = await t.any<Product>(
      `${selectProduct}
       WHERE ${pageConditions.join(' AND ')}
       GROUP BY p.sku
       ORDER BY p.sku
       LIMIT $(limit)`,
      params
    )
    // total reflects the full filtered set (ignores the cursor) for display.
    const { total } = await t.one<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM products p WHERE ${filters.join(' AND ')}`,
      params
    )
    const nextCursor =
      items.length === limit ? items[items.length - 1].sku : null
    return { items, total, nextCursor }
  })
}

export async function listCategories(): Promise<string[]> {
  const rows = await db.any<{ category: string }>(
    `SELECT DISTINCT category FROM products
     WHERE category IS NOT NULL AND deleted_at IS NULL
     ORDER BY category`
  )
  return rows.map((r) => r.category)
}

export async function findBySku(sku: string): Promise<Product | null> {
  return db.oneOrNone<Product>(
    `${selectProduct} WHERE p.sku = $(sku) AND p.deleted_at IS NULL GROUP BY p.sku`,
    { sku }
  )
}

// Returns null when the SKU already exists (ON CONFLICT DO NOTHING).
export async function create(
  data: CreateProduct,
  actorId: number
): Promise<Product | null> {
  const inserted = await db.oneOrNone<{ sku: string }>(
    `INSERT INTO products
       (sku, title, image, price, description, category, created_by, updated_by)
     VALUES
       ($(sku), $(title), $(image), $(price), $(description), $(category),
        $(actorId), $(actorId))
     ON CONFLICT (sku) DO NOTHING
     RETURNING sku`,
    {
      ...data,
      description: data.description ?? null,
      category: data.category ?? null,
      actorId,
    }
  )
  return inserted ? findBySku(inserted.sku) : null
}

// Returns null when the SKU does not exist (or is soft-deleted). sku is immutable.
export async function update(
  sku: string,
  data: UpdateProduct,
  actorId: number
): Promise<Product | null> {
  const updated = await db.oneOrNone<{ sku: string }>(
    `UPDATE products
     SET title = $(title),
         image = $(image),
         price = $(price),
         description = $(description),
         category = $(category),
         updated_at = now(),
         updated_by = $(actorId)
     WHERE sku = $(sku) AND deleted_at IS NULL
     RETURNING sku`,
    {
      ...data,
      sku,
      description: data.description ?? null,
      category: data.category ?? null,
      actorId,
    }
  )
  return updated ? findBySku(updated.sku) : null
}

// Inserts many products in one statement, skipping SKUs that already exist.
// Returns how many rows were actually inserted (new SKUs).
export async function bulkInsertIgnore(
  rows: ImportRow[],
  actorId: number
): Promise<number> {
  if (rows.length === 0) return 0
  const withActor = rows.map((r) => ({
    ...r,
    created_by: actorId,
    updated_by: actorId,
  }))
  const insert = pgp.helpers.insert(withActor, importColumns)
  const inserted = await db.any<{ sku: string }>(
    `${insert} ON CONFLICT (sku) DO NOTHING RETURNING sku`
  )
  return inserted.length
}

// Soft delete: mark the product (and its adjustments) deleted in one transaction,
// locking the product row so it serializes with concurrent adjustments.
export async function remove(sku: string, actorId: number): Promise<boolean> {
  return db.tx(async (t) => {
    const locked = await t.oneOrNone<{ sku: string }>(
      'SELECT sku FROM products WHERE sku = $(sku) AND deleted_at IS NULL FOR UPDATE',
      { sku }
    )
    if (!locked) return false

    await t.none(
      `UPDATE adjustment_transactions
       SET deleted_at = now(), deleted_by = $(actorId),
           updated_at = now(), updated_by = $(actorId)
       WHERE sku = $(sku) AND deleted_at IS NULL`,
      { sku, actorId }
    )
    await t.none(
      `UPDATE products
       SET deleted_at = now(), deleted_by = $(actorId),
           updated_at = now(), updated_by = $(actorId)
       WHERE sku = $(sku)`,
      { sku, actorId }
    )
    return true
  })
}
