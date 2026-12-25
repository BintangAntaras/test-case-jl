import { create } from 'zustand'
import { api, errorMessage } from '@/lib/api'
import type { CreateProductInput, ImportResult, Product } from '@/lib/types'

const PAGE_SIZE = 8

interface ProductsState {
  items: Product[]
  page: number
  total: number
  loading: boolean
  error: string | null
  hasMore: boolean
  category: string | null // null = all categories
  categories: string[]
  loadNext: () => Promise<void>
  reload: () => Promise<void>
  loadCategories: () => Promise<void>
  setCategory: (category: string | null) => Promise<void>
  create: (input: CreateProductInput) => Promise<void>
  remove: (sku: string) => Promise<void>
  importFromDummyJson: () => Promise<ImportResult>
  patchStock: (sku: string, stock: number) => void
}

export const useProductsStore = create<ProductsState>((set, get) => ({
  items: [],
  page: 0,
  total: 0,
  loading: false,
  error: null,
  hasMore: true,
  category: null,
  categories: [],

  loadNext: async () => {
    const { loading, hasMore, page, items, category } = get()
    if (loading || !hasMore) return
    set({ loading: true, error: null })
    try {
      const next = page + 1
      const res = await api.products.list(next, PAGE_SIZE, category ?? undefined)
      const merged = next === 1 ? res.items : [...items, ...res.items]
      set({
        items: merged,
        page: next,
        total: res.total,
        hasMore: merged.length < res.total,
        loading: false,
      })
    } catch (e) {
      set({ error: errorMessage(e), loading: false })
    }
  },

  reload: async () => {
    set({ items: [], page: 0, total: 0, hasMore: true, error: null })
    await get().loadNext()
  },

  loadCategories: async () => {
    try {
      const categories = await api.products.categories()
      set({ categories })
    } catch {
      // non-critical; leave the filter empty
    }
  },

  setCategory: async (category) => {
    set({ category })
    await get().reload()
  },

  // These rethrow on failure so the calling form can show the API error.
  create: async (input) => {
    await api.products.create(input)
    await get().reload()
  },

  remove: async (sku) => {
    await api.products.remove(sku)
    set((s) => ({
      items: s.items.filter((p) => p.sku !== sku),
      total: Math.max(0, s.total - 1),
    }))
  },

  importFromDummyJson: async () => {
    const result = await api.products.import()
    await get().reload()
    return result
  },

  // Update the cached stock for one product (e.g. after a purchase).
  patchStock: (sku, stock) =>
    set((s) => ({
      items: s.items.map((p) => (p.sku === sku ? { ...p, stock } : p)),
    })),
}))
