import { db } from '../db.ts'
import type {
  CreateProduct,
  Product,
  UpdateProduct,
} from '../schemas/products.ts'

// price -> float8 so it serializes as a JSON number (NUMERIC comes back as text).
// stock is calculated as the sum of its adjustments' qty.
const selectProduct = `
  SELECT p.sku,
         p.title,
         p.image,
         p.price::float8 AS price,
         p.description,
         COALESCE(SUM(a.qty), 0)::int AS stock
  FROM products p
  LEFT JOIN adjustment_transactions a ON a.sku = p.sku
`

export async function list(
  limit: number,
  offset: number
): Promise<{ items: Product[]; total: number }> {
  return db.task(async (t) => {
    const items = await t.any<Product>(
      `${selectProduct}
       GROUP BY p.sku
       ORDER BY p.sku
       LIMIT $(limit) OFFSET $(offset)`,
      { limit, offset }
    )
    const { total } = await t.one<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM products'
    )
    return { items, total }
  })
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
    `INSERT INTO products (sku, title, image, price, description)
     VALUES ($(sku), $(title), $(image), $(price), $(description))
     ON CONFLICT (sku) DO NOTHING
     RETURNING sku`,
    { ...data, description: data.description ?? null }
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
         description = $(description)
     WHERE sku = $(sku)
     RETURNING sku`,
    { ...data, sku, description: data.description ?? null }
  )
  return updated ? findBySku(updated.sku) : null
}

export async function remove(sku: string): Promise<boolean> {
  const deleted = await db.oneOrNone<{ sku: string }>(
    'DELETE FROM products WHERE sku = $(sku) RETURNING sku',
    { sku }
  )
  return deleted !== null
}
