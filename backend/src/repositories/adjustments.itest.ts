// Integration tests — run against a real (migrated) Postgres. They exercise the
// stock rules and concurrency (SELECT ... FOR UPDATE) that can't be unit-tested.
// Data is namespaced with a per-process prefix and cleaned up afterwards, so it
// never touches other rows. Run with: npm run test:integration
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { db, pgp } from '../db.ts'
import * as adjustments from './adjustments.ts'
import * as products from './products.ts'

const PREFIX = `ITEST-${process.pid}-`
const TEST_EMAIL = `itest-${process.pid}@test.local`
let actorId: number

before(async () => {
  // A user is needed for the created_by / updated_by foreign keys.
  const u = await db.one<{ id: number }>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($(email), 'x', 'admin')
     ON CONFLICT (email) DO UPDATE SET role = 'admin'
     RETURNING id::int AS id`,
    { email: TEST_EMAIL }
  )
  actorId = u.id
})

after(async () => {
  // Delete children (which reference the user) before the user itself.
  await db.none('DELETE FROM adjustment_transactions WHERE sku LIKE $(p)', {
    p: `${PREFIX}%`,
  })
  await db.none('DELETE FROM products WHERE sku LIKE $(p)', { p: `${PREFIX}%` })
  await db.none('DELETE FROM users WHERE email = $(email)', { email: TEST_EMAIL })
  await pgp.end()
})

async function freshProduct(suffix: string, price = 1): Promise<string> {
  const sku = PREFIX + suffix
  // Hard-remove any leftovers so we start from a clean, active product.
  await db.none('DELETE FROM adjustment_transactions WHERE sku = $(sku)', { sku })
  await db.none('DELETE FROM products WHERE sku = $(sku)', { sku })
  await products.create({ sku, title: 't', image: 'i', price }, actorId)
  return sku
}

async function stockOf(sku: string): Promise<number> {
  const p = await products.findBySku(sku)
  return p ? p.stock : 0
}

test('create cannot drive stock below 0', async () => {
  const sku = await freshProduct('create-neg')
  const r = await adjustments.create(sku, -5, actorId)
  assert.equal(r.ok, false)
  if (!r.ok) assert.equal(r.reason, 'insufficient_stock')
  assert.equal(await stockOf(sku), 0)
})

test('create / update / delete all enforce stock >= 0', async () => {
  const sku = await freshProduct('rules')

  const inAdj = await adjustments.create(sku, 10, actorId) // +10
  assert.equal(inAdj.ok, true)
  assert.equal(await stockOf(sku), 10)

  assert.equal((await adjustments.create(sku, -8, actorId)).ok, true) // -> 2
  assert.equal(await stockOf(sku), 2)

  // Deleting the +10 would leave -8 -> must be rejected, stock unchanged.
  const inId = inAdj.ok ? inAdj.adjustment.id : 0
  const del = await adjustments.remove(inId, actorId)
  assert.equal(del.ok, false)
  if (!del.ok) assert.equal(del.reason, 'insufficient_stock')
  assert.equal(await stockOf(sku), 2)

  // Updating the +10 to +6 -> 2 - 10 + 6 = -2 < 0 -> rejected.
  const badUpdate = await adjustments.update(inId, 6, actorId)
  assert.equal(badUpdate.ok, false)
  // Updating the +10 to +9 -> 2 - 10 + 9 = 1 -> ok.
  const okUpdate = await adjustments.update(inId, 9, actorId)
  assert.equal(okUpdate.ok, true)
  assert.equal(await stockOf(sku), 1)
})

test('concurrent stock-outs never drive stock below 0', async () => {
  const sku = await freshProduct('race')
  await adjustments.create(sku, 5, actorId) // stock 5

  const CONCURRENCY = 8
  const results = await Promise.all(
    Array.from({ length: CONCURRENCY }, () =>
      adjustments.create(sku, -1, actorId)
    )
  )

  const succeeded = results.filter((r) => r.ok).length
  const rejected = results.filter((r) => !r.ok).length
  assert.equal(succeeded, 5, 'exactly 5 of 8 should succeed')
  assert.equal(rejected, 3)
  assert.equal(await stockOf(sku), 0, 'final stock must be exactly 0, never negative')
})

test('soft-deleting a product soft-deletes its adjustments', async () => {
  const sku = await freshProduct('cascade')
  await adjustments.create(sku, 3, actorId)

  const removed = await products.remove(sku, actorId)
  assert.equal(removed, true)

  // Product hidden from reads, and its adjustments hidden too.
  assert.equal(await products.findBySku(sku), null)
  const { items, total } = await adjustments.list(100, 0, sku)
  assert.equal(items.length, 0)
  assert.equal(total, 0)
})
