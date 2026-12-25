import { create } from 'zustand'
import { api, errorMessage } from '@/lib/api'
import type { Adjustment } from '@/lib/types'

const PAGE_SIZE = 10

interface AdjustmentsState {
  items: Adjustment[]
  page: number
  total: number
  limit: number
  loading: boolean
  error: string | null
  load: (page?: number) => Promise<void>
  // These rethrow on failure so the caller can surface the API error.
  create: (sku: string, qty: number) => Promise<void>
  update: (id: number, qty: number) => Promise<void>
  remove: (id: number) => Promise<void>
}

export const useAdjustmentsStore = create<AdjustmentsState>((set, get) => ({
  items: [],
  page: 1,
  total: 0,
  limit: PAGE_SIZE,
  loading: false,
  error: null,

  load: async (page = get().page) => {
    set({ loading: true, error: null })
    try {
      const res = await api.adjustments.list(page, PAGE_SIZE)
      set({ items: res.items, total: res.total, page, loading: false })
    } catch (e) {
      set({ error: errorMessage(e), loading: false })
    }
  },

  create: async (sku, qty) => {
    await api.adjustments.create({ sku, qty })
    await get().load(1) // newest first (backend orders by id desc)
  },

  update: async (id, qty) => {
    await api.adjustments.update(id, qty)
    await get().load()
  },

  remove: async (id) => {
    await api.adjustments.remove(id)
    const { items, page } = get()
    // Step back a page if we just removed the only row on a non-first page.
    const target = items.length === 1 && page > 1 ? page - 1 : page
    await get().load(target)
  },
}))
