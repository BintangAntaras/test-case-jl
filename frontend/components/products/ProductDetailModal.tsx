'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/Modal'
import { api } from '@/lib/api'
import type { Product } from '@/lib/types'
import { errorMessage } from '@/store/products'

interface ProductDetailModalProps {
  sku: string | null
  onClose: () => void
}

export function ProductDetailModal({ sku, onClose }: ProductDetailModalProps) {
  return (
    <Modal open={sku !== null} onClose={onClose} title="Product detail">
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
    <div className="flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={product.image}
        alt={product.title}
        className="aspect-square w-full rounded bg-gray-100 object-cover"
      />
      <h3 className="text-lg font-semibold">{product.title}</h3>
      <dl className="grid grid-cols-2 gap-y-1 text-sm">
        <dt className="text-gray-500">SKU</dt>
        <dd>{product.sku}</dd>
        <dt className="text-gray-500">Price</dt>
        <dd>${product.price.toFixed(2)}</dd>
        <dt className="text-gray-500">Stock</dt>
        <dd>{product.stock}</dd>
      </dl>
      {product.description && (
        <p className="text-sm text-gray-600">{product.description}</p>
      )}
    </div>
  )
}
