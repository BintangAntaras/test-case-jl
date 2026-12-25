import type { ImportRow } from '../clients/dummyjson.ts'
import { db, pgp } from '../db.ts'
import type {
  CreateProduct,
  Product,
  UpdateProduct,
} from '../schemas/products.ts'

const importColumns = new pgp.helpers.ColumnSet(
  ['sku', 'title', 'image', 'price', 'description', 'category'],
  { table: 'products' }
)

// price -> float8 so it serializes as a JSON number (NUMERIC comes back as text).
// stock is calculated as the sum of its adjustments' qty.
const selectProduct = `
  SELECT p.sku,
         p.title,
         p.image,
         p.price::float8 AS price,
         p.description,
         p.category,
         COALESCE(SUM(a.qty), 0)::int AS stock
  FROM products p
  LEFT JOIN adjustment_transactions a ON a.sku = p.sku
`

// Keyset pagination: rows ordered by sku, returning items after `cursor`.
// O(1) per page (index range scan) regardless of depth, unlike OFFSET.
export async function list(
  limit: number,
  cursor?: string,
  category?: string
): Promise<{ items: Product[]; total: number; nextCursor: string | null }> {
  const conditions: string[] = []
  const params: Record<string, unknown> = { limit }
  if (category) {
    conditions.push('p.category = $(category)')
    params.category = category
  }
  if (cursor) {
    conditions.push('p.sku > $(cursor)')
    params.cursor = cursor
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  return db.task(async (t) => {
    const items = await t.any<Product>(
      `${selectProduct}
       ${where}
       GROUP BY p.sku
       ORDER BY p.sku
       LIMIT $(limit)`,
      params
    )
    // total reflects the full filtered set (ignores the cursor) for display.
    const { total } = await t.one<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM products p ${
        category ? 'WHERE p.category = $(category)' : ''
      }`,
      category ? { category } : {}
    )
    const nextCursor =
      items.length === limit ? items[items.length - 1].sku : null
    return { items, total, nextCursor }
  })
}

export async function listCategories(): Promise<string[]> {
  const rows = await db.any<{ category: string }>(
    `SELECT DISTINCT category FROM products
     WHERE category IS NOT NULL
     ORDER BY category`
  )
  return rows.map((r) => r.category)
}

export async function findBySku(sku: string): Promise<Product | null> {
  return db.oneOrNone<Product>(
    `${selectProduct} WHERE p.sku = $(sku) GROUP BY p.sku`,
    { sku }
  )
}

// Returns null when the SKU already exists (ON CONFLICT DO NOTHING).
export async function create(data: CreateProduct): Promise<Product | null> {
  const inserted = await db.oneOrNone<{ sku: string }>(
    `INSERT INTO products (sku, title, image, price, description, category)
     VALUES ($(sku), $(title), $(image), $(price), $(description), $(category))
     ON CONFLICT (sku) DO NOTHING
     RETURNING sku`,
    {
      ...data,
      description: data.description ?? null,
      category: data.category ?? null,
    }
  )
  return inserted ? findBySku(inserted.sku) : null
}

// Returns null when the SKU does not exist. sku itself is immutable.
export async function update(
  sku: string,
  data: UpdateProduct
): Promise<Product | null> {
  const updated = await db.oneOrNone<{ sku: string }>(
    `UPDATE products
     SET title = $(title),
         image = $(image),
         price = $(price),
         description = $(description),
         category = $(category)
     WHERE sku = $(sku)
     RETURNING sku`,
    {
      ...data,
      sku,
      description: data.description ?? null,
      category: data.category ?? null,
    }
  )
  return updated ? findBySku(updated.sku) : null
}

// Inserts many products in one statement, skipping SKUs that already exist.
// Returns how many rows were actually inserted (new SKUs).
export async function bulkInsertIgnore(rows: ImportRow[]): Promise<number> {
  if (rows.length === 0) return 0
  const insert = pgp.helpers.insert(rows, importColumns)
  const inserted = await db.any<{ sku: string }>(
    `${insert} ON CONFLICT (sku) DO NOTHING RETURNING sku`
  )
  return inserted.length
}

export async function remove(sku: string): Promise<boolean> {
  const deleted = await db.oneOrNone<{ sku: string }>(
    'DELETE FROM products WHERE sku = $(sku) RETURNING sku',
    { sku }
  )
  return deleted !== null
}
