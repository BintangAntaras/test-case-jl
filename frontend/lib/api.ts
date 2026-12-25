import type {
  Adjustment,
  CreateProductInput,
  ImportResult,
  Paginated,
  Product,
  UpdateProductInput,
} from './types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

/** Error carrying the backend's message + HTTP status, so the UI can show it. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
  })

  if (!res.ok) {
    let message = res.statusText
    try {
      const body = await res.json()
      if (body?.error) message = body.error
    } catch {
      // response had no JSON body; keep the status text
    }
    throw new ApiError(res.status, message)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

const sku = (s: string) => encodeURIComponent(s)

export const api = {
  products: {
    list: (page: number, limit = 8) =>
      request<Paginated<Product>>(`/products?page=${page}&limit=${limit}`),
    detail: (s: string) => request<Product>(`/products/${sku(s)}`),
    create: (data: CreateProductInput) =>
      request<Product>('/products', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (s: string, data: UpdateProductInput) =>
      request<Product>(`/products/${sku(s)}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    remove: (s: string) =>
      request<void>(`/products/${sku(s)}`, { method: 'DELETE' }),
    import: () => request<ImportResult>('/products/import', { method: 'POST' }),
  },

  adjustments: {
    list: (page: number, limit = 10, filterSku?: string) =>
      request<Paginated<Adjustment>>(
        `/adjustments?page=${page}&limit=${limit}` +
          (filterSku ? `&sku=${sku(filterSku)}` : '')
      ),
    detail: (id: number) => request<Adjustment>(`/adjustments/${id}`),
    create: (data: { sku: string; qty: number }) =>
      request<Adjustment>('/adjustments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, qty: number) =>
      request<Adjustment>(`/adjustments/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ qty }),
      }),
    remove: (id: number) =>
      request<void>(`/adjustments/${id}`, { method: 'DELETE' }),
  },
}
