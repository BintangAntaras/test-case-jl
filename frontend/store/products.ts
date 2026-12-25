import { create } from 'zustand'
import { api, errorMessage } from '@/lib/api'
import type {
  CreateProductInput,
  ImportResult,
  Product,
  UpdateProductInput,
} from '@/lib/types'

const PAGE_SIZE = 8

interface ProductsState {
  items: Product[]
  cursor: string | null // last loaded sku; null before the first page
  total: number
  loading: boolean
  error: string | null
  hasMore: boolean
  category: string | null // null = all categories
  categories: string[]
  search: string // '' = no search
  loadNext: () => Promise<void>
  reload: () => Promise<void>
  loadCategories: () => Promise<void>
  setCategory: (category: string | null) => Promise<void>
  setSearch: (search: string) => Promise<void>
  create: (input: CreateProductInput) => Promise<void>
  update: (sku: string, input: UpdateProductInput) => Promise<void>
  remove: (sku: string) => Promise<void>
  importFromDummyJson: () => Promise<ImportResult>
  patchStock: (sku: string, stock: number) => void
}

export const useProductsStore = create<ProductsState>((set, get) => ({
  items: [],
  cursor: null,
  total: 0,
  loading: false,
  error: null,
  hasMore: true,
  category: null,
  categories: [],
  search: '',

  loadNext: async () => {
    const { loading, hasMore, cursor, items, category, search } = get()
    if (loading || !hasMore) return
    set({ loading: true, error: null })
    try {
      const res = await api.products.list(
        PAGE_SIZE,
        cursor ?? undefined,
        category ?? undefined,
        search || undefined
      )
      set({
        items: [...items, ...res.items],
        cursor: res.nextCursor,
        total: res.total,
        hasMore: res.nextCursor !== null,
        loading: false,
      })
    } catch (e) {
      set({ error: errorMessage(e), loading: false })
    }
  },

  reload: async () => {
    set({ items: [], cursor: null, total: 0, hasMore: true, error: null })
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

  setSearch: async (search) => {
    set({ search })
    await get().reload()
  },

  // These rethrow on failure so the calling form can show the API error.
  create: async (input) => {
    await api.products.create(input)
    await get().reload()
  },

  // sku is immutable, so the row keeps its position; replace it in place.
  update: async (sku, input) => {
    const updated = await api.products.update(sku, input)
    set((s) => ({
      items: s.items.map((p) => (p.sku === sku ? updated : p)),
    }))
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
