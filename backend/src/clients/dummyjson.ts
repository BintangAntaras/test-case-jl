import { config } from '../env.ts'
import { HttpError } from '../errors.ts'

export interface ImportRow {
  sku: string
  title: string
  image: string
  price: number
  description: string | null
  category: string | null
}

interface DummyProduct {
  sku: string
  title: string
  price: number
  description: string | null
  thumbnail: string
  category: string | null
}

interface DummyResponse {
  products: DummyProduct[]
  total: number
}

// Fetches every product from DummyJSON, paging with limit/skip, and maps each
// to our product shape. De-duplicates by sku so a single bulk insert never
// carries the same key twice.
export async function fetchAllProducts(pageSize = 30): Promise<ImportRow[]> {
  const bySku = new Map<string, ImportRow>()
  let skip = 0
  let total = Number.POSITIVE_INFINITY

  while (skip < total) {
    const url =
      `${config.dummyJsonUrl}/products` +
      `?limit=${pageSize}&skip=${skip}&select=sku,title,price,description,thumbnail,category`

    const res = await fetch(url)
    if (!res.ok) {
      throw new HttpError(502, `DummyJSON request failed (${res.status})`)
    }

    const data = (await res.json()) as DummyResponse
    total = data.total

    if (data.products.length === 0) break

    for (const p of data.products) {
      if (!p.sku) continue
      bySku.set(p.sku, {
        sku: p.sku,
        title: p.title,
        image: p.thumbnail,
        price: p.price,
        description: p.description ?? null,
        category: p.category ?? null,
      })
    }

    skip += pageSize
  }

  return [...bySku.values()]
}
