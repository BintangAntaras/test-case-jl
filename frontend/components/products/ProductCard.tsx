'use client'

import type { Product } from '@/lib/types'

interface ProductCardProps {
  product: Product
  onOpen: () => void
  onDelete?: () => void
}

export function ProductCard({ product, onOpen, onDelete }: ProductCardProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-black/10">
      <button
        type="button"
        onClick={onOpen}
        className="block aspect-square overflow-hidden bg-gray-100"
      >
        {/* Plain img: product image URLs are arbitrary user input. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <button
          type="button"
          onClick={onOpen}
          className="line-clamp-2 text-left text-sm font-medium hover:underline"
        >
          {product.title}
        </button>
        <p className="truncate text-xs text-gray-500">{product.sku}</p>

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-semibold">${product.price.toFixed(2)}</span>
          <span className="text-xs text-gray-500">Stock: {product.stock}</span>
        </div>

        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="mt-2 rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
