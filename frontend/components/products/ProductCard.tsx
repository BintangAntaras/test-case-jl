'use client'

import { formatCategory } from '@/lib/format'
import type { Product } from '@/lib/types'

interface ProductCardProps {
  product: Product
  onOpen: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ProductCard({
  product,
  onOpen,
  onEdit,
  onDelete,
}: ProductCardProps) {
  const inStock = product.stock > 0

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-black/10 bg-surface shadow-sm transition hover:shadow-md">
      <button
        type="button"
        onClick={onOpen}
        className="relative block aspect-square overflow-hidden bg-gray-100"
      >
        {/* Plain img: product image URLs are arbitrary user input. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {product.category && (
          <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {formatCategory(product.category)}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <button
          type="button"
          onClick={onOpen}
          className="line-clamp-2 text-left text-sm font-medium transition hover:text-blue-600"
        >
          {product.title}
        </button>
        <p className="truncate text-xs text-gray-400">{product.sku}</p>

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-base font-semibold">
            ${product.price.toFixed(2)}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              inStock
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-600'
            }`}
          >
            {inStock ? `Stock ${product.stock}` : 'Out of stock'}
          </span>
        </div>

        {(onEdit || onDelete) && (
          <div className="mt-2 flex gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="flex-1 rounded-lg border border-black/15 px-2 py-1 text-xs transition hover:bg-black/5"
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="flex-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 transition hover:bg-red-50"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
