import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { fetchAllProducts } from './dummyjson.ts'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

interface Dummy {
  sku: string
  title: string
  price: number
  description: string | null
  thumbnail: string
  category: string
}

const make = (sku: string, i: number): Dummy => ({
  sku,
  title: `T-${sku}`,
  price: i,
  description: i % 2 ? null : `desc-${i}`,
  thumbnail: `thumb-${sku}`,
  category: `cat-${i}`,
})

// Stub global fetch to serve `all` in limit/skip pages, like DummyJSON.
function stubFetch(all: Dummy[]) {
  globalThis.fetch = (async (url: string | URL) => {
    const u = new URL(String(url))
    const limit = Number(u.searchParams.get('limit'))
    const skip = Number(u.searchParams.get('skip'))
    const products = all.slice(skip, skip + limit)
    return {
      ok: true,
      status: 200,
      json: async () => ({ products, total: all.length }),
    }
  }) as unknown as typeof fetch
}

test('paginates through every page and maps fields', async () => {
  const all = [make('A', 1), make('B', 2), make('C', 3), make('D', 4), make('E', 5)]
  stubFetch(all)

  const rows = await fetchAllProducts(2) // page size 2 -> 3 requests
  assert.equal(rows.length, 5)

  const a = rows.find((r) => r.sku === 'A')
  assert.ok(a)
  assert.equal(a.image, 'thumb-A') // thumbnail -> image
  assert.equal(a.title, 'T-A')
  assert.equal(a.category, 'cat-1')
  assert.equal(a.description, null) // A has i=1 (odd) -> null in the stub

  const b = rows.find((r) => r.sku === 'B')
  assert.ok(b)
  assert.equal(b.description, 'desc-2') // B has i=2 (even) -> string
})

test('de-duplicates by sku across pages', async () => {
  const all = [make('X', 1), make('Y', 2), make('X', 3)] // duplicate X
  stubFetch(all)

  const rows = await fetchAllProducts(2)
  assert.equal(rows.length, 2)
  assert.deepEqual(
    rows.map((r) => r.sku).sort(),
    ['X', 'Y']
  )
})

test('throws on a non-ok response', async () => {
  globalThis.fetch = (async () => ({
    ok: false,
    status: 503,
    json: async () => ({}),
  })) as unknown as typeof fetch

  await assert.rejects(
    () => fetchAllProducts(2),
    /DummyJSON request failed \(503\)/
  )
})
