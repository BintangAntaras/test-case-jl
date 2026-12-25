'use client'

import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ProductCard } from '@/components/products/ProductCard'
import { ProductDetailModal } from '@/components/products/ProductDetailModal'
import { ProductFormModal } from '@/components/products/ProductFormModal'
import { errorMessage } from '@/lib/api'
import { formatCategory } from '@/lib/format'
import type { Product } from '@/lib/types'
import { useAuthStore } from '@/store/auth'
import { useProductsStore } from '@/store/products'

export default function ProductsPage() {
  const items = useProductsStore((s) => s.items)
  const loading = useProductsStore((s) => s.loading)
  const error = useProductsStore((s) => s.error)
  const total = useProductsStore((s) => s.total)
  const loadNext = useProductsStore((s) => s.loadNext)
  const remove = useProductsStore((s) => s.remove)
  const importFromDummyJson = useProductsStore((s) => s.importFromDummyJson)
  const category = useProductsStore((s) => s.category)
  const categories = useProductsStore((s) => s.categories)
  const setCategory = useProductsStore((s) => s.setCategory)
  const setSearch = useProductsStore((s) => s.setSearch)
  const loadCategories = useProductsStore((s) => s.loadCategories)
  const hasMore = useProductsStore((s) => s.hasMore)
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')

  const [formOpen, setFormOpen] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [detailSku, setDetailSku] = useState<string | null>(null)
  const [deleteSku, setDeleteSku] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const firstSearch = useRef(true)

  const deleteTarget = items.find((p) => p.sku === deleteSku)

  // Initial page load + category options.
  useEffect(() => {
    loadNext()
    loadCategories()
  }, [loadNext, loadCategories])

  // Debounce the search box so we don't query on every keystroke. Skips the
  // initial mount (the effect above already loads the first page).
  useEffect(() => {
    if (firstSearch.current) {
      firstSearch.current = false
      return
    }
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(timer)
  }, [searchInput, setSearch])

  // Infinite scroll: load the next page when the sentinel scrolls into view.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadNext()
      },
      { rootMargin: '200px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadNext])

  // Top up after each load: if the sentinel is still within the trigger zone
  // (first page didn't overflow the viewport), keep loading. Without this the
  // IntersectionObserver never re-fires on screens where content barely exceeds
  // the viewport, so infinite scroll would stall.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || loading || !hasMore) return
    if (el.getBoundingClientRect().top <= window.innerHeight + 200) {
      loadNext()
    }
  }, [items, loading, hasMore, loadNext])

  async function onImport() {
    setImporting(true)
    setNotice(null)
    try {
      const r = await importFromDummyJson()
      await loadCategories()
      setNotice(`Imported ${r.imported}, skipped ${r.skipped}.`)
    } catch (e) {
      setNotice(errorMessage(e))
    } finally {
      setImporting(false)
    }
  }

  async function confirmDelete() {
    if (!deleteSku) return
    setDeleting(true)
    setNotice(null)
    try {
      await remove(deleteSku)
      setDeleteSku(null)
    } catch (e) {
      setNotice(errorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold">
            Products <span className="text-sm text-gray-500">({total})</span>
          </h1>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or SKU…"
            aria-label="Search products"
            className="w-56 rounded-lg border border-black/15 bg-surface px-3 py-1.5 text-sm outline-none focus:border-blue-500"
          />
          <select
            value={category ?? ''}
            onChange={(e) => setCategory(e.target.value || null)}
            className="rounded-lg border border-black/15 bg-surface px-2 py-1.5 text-sm"
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {formatCategory(c)}
              </option>
            ))}
          </select>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onImport}
              disabled={importing}
              className="rounded-lg border border-black/15 bg-surface px-3 py-2 text-sm transition hover:bg-black/5 disabled:opacity-50"
            >
              {importing ? 'Importing…' : 'Import from DummyJSON'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditProduct(null)
                setFormOpen(true)
              }}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Add product
            </button>
          </div>
        )}
      </div>

      {notice && (
        <p className="mb-3 rounded bg-blue-50 px-3 py-2 text-sm text-blue-700">
          {notice}
        </p>
      )}
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((product) => (
          <ProductCard
            key={product.sku}
            product={product}
            onOpen={() => setDetailSku(product.sku)}
            onEdit={
              isAdmin
                ? () => {
                    setEditProduct(product)
                    setFormOpen(true)
                  }
                : undefined
            }
            onDelete={isAdmin ? () => setDeleteSku(product.sku) : undefined}
          />
        ))}
      </div>

      {items.length === 0 && !loading && !error && (
        <p className="py-16 text-center text-gray-500">
          {searchInput || category
            ? 'No products match your search.'
            : 'No products yet. Import from DummyJSON or add one.'}
        </p>
      )}
      {loading && <p className="py-6 text-center text-gray-500">Loading…</p>}

      <div ref={sentinelRef} className="h-1" />

      <ProductFormModal
        open={formOpen}
        product={editProduct}
        onClose={() => setFormOpen(false)}
      />
      <ProductDetailModal sku={detailSku} onClose={() => setDetailSku(null)} />
      <ConfirmDialog
        open={deleteSku !== null}
        title="Delete product"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" (${deleteTarget.sku})? Its stock adjustments will be removed too. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteSku(null)}
      />
    </div>
  )
}
