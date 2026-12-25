'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Modal } from '@/components/Modal'
import { api, errorMessage } from '@/lib/api'
import { formatCategory } from '@/lib/format'
import type { Product } from '@/lib/types'
import { useAuthStore } from '@/store/auth'
import { useProductsStore } from '@/store/products'

interface ProductDetailModalProps {
  sku: string | null
  onClose: () => void
}

export function ProductDetailModal({ sku, onClose }: ProductDetailModalProps) {
  return (
    <Modal
      open={sku !== null}
      onClose={onClose}
      title="Product detail"
      maxWidthClass="max-w-2xl"
    >
      {/* Keyed by sku so each product gets a fresh fetch/state. */}
      {sku !== null && <DetailContent key={sku} sku={sku} />}
    </Modal>
  )
}

function DetailContent({ sku }: { sku: string }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api.products
      .detail(sku)
      .then((p) => active && setProduct(p))
      .catch((e) => active && setError(errorMessage(e)))
    return () => {
      active = false
    }
  }, [sku])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!product) return <p className="text-sm text-gray-500">Loading…</p>

  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      {/* Left: image */}
      <div className="sm:w-1/2 sm:shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.title}
          className="aspect-square w-full rounded bg-gray-100 object-cover"
        />
      </div>

      {/* Right: details + buy */}
      <div className="flex flex-1 flex-col gap-3">
        <h3 className="text-lg font-semibold">{product.title}</h3>
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-gray-500">SKU</dt>
          <dd>{product.sku}</dd>
          <dt className="text-gray-500">Price</dt>
          <dd>${product.price.toFixed(2)}</dd>
          <dt className="text-gray-500">Category</dt>
          <dd>{product.category ? formatCategory(product.category) : '—'}</dd>
          <dt className="text-gray-500">Stock</dt>
          <dd>{product.stock}</dd>
        </dl>
        {product.description && (
          <p className="text-sm text-gray-600">{product.description}</p>
        )}

        <div className="mt-auto">
          <BuySection product={product} onBought={setProduct} />
        </div>
      </div>
    </div>
  )
}

function BuySection({
  product,
  onBought,
}: {
  product: Product
  onBought: (p: Product) => void
}) {
  const user = useAuthStore((s) => s.user)
  const patchStock = useProductsStore((s) => s.patchStock)
  const [qty, setQty] = useState('1')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Admins manage products; buying is a customer (user) action only.
  if (user?.role === 'admin') return null

  if (!user) {
    return (
      <p className="border-t border-black/10 pt-3 text-sm text-gray-500">
        <Link href="/login" className="text-blue-600">
          Log in
        </Link>{' '}
        to buy this product.
      </p>
    )
  }

  async function onBuy() {
    setError(null)
    setMessage(null)
    setBusy(true)
    try {
      const updated = await api.products.buy(product.sku, Number(qty))
      onBought(updated)
      patchStock(updated.sku, updated.stock)
      setMessage(`Bought ${qty}. Stock is now ${updated.stock}.`)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-black/10 pt-3">
      <div className="flex items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          Quantity
          <input
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="w-24 rounded-lg border border-black/15 bg-transparent px-2 py-1.5 outline-none focus:border-blue-500"
          />
        </label>
        <button
          type="button"
          onClick={onBuy}
          disabled={busy || product.stock <= 0}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50"
        >
          {product.stock <= 0 ? 'Out of stock' : busy ? 'Buying…' : 'Buy'}
        </button>
      </div>
      {message && <p className="text-sm text-green-700">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
