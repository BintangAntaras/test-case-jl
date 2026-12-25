import type {
  Adjustment,
  AuthResponse,
  CreateProductInput,
  ImportResult,
  Paginated,
  Product,
  ProductPage,
  UpdateProductInput,
  User,
} from './types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
const TOKEN_KEY = 'jubelio_token'

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/** Error carrying the backend's message + HTTP status, so the UI can show it. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

/** Extracts a user-facing message from an error thrown by the API client. */
export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message
  return 'Something went wrong'
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  // Only send a JSON content-type when there is a body — otherwise Fastify
  // rejects the empty body of a GET/DELETE with a 400.
  const headers: Record<string, string> = options?.body
    ? { 'content-type': 'application/json' }
    : {}

  const token = getToken()
  if (token) headers.authorization = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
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
  auth: {
    register: (email: string, password: string) =>
      request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    login: (email: string, password: string) =>
      request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<User>('/auth/me'),
  },

  products: {
    list: (limit = 8, cursor?: string, category?: string, search?: string) =>
      request<ProductPage>(
        `/products?limit=${limit}` +
          (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '') +
          (category ? `&category=${encodeURIComponent(category)}` : '') +
          (search ? `&search=${encodeURIComponent(search)}` : '')
      ),
    categories: () => request<string[]>('/products/categories'),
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
    buy: (s: string, qty: number) =>
      request<Product>(`/products/${sku(s)}/buy`, {
        method: 'POST',
        body: JSON.stringify({ qty }),
      }),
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
