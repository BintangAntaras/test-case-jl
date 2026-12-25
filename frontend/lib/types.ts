export type Role = 'admin' | 'user'

export interface User {
  id: number
  email: string
  role: Role
}

export interface AuthResponse {
  token: string
  user: User
}

export interface Product {
  sku: string
  title: string
  image: string
  price: number
  description: string | null
  category: string | null
  stock: number
}

export interface CreateProductInput {
  sku: string
  title: string
  image: string
  price: number
  description?: string | null
  category?: string | null
}

export interface UpdateProductInput {
  title: string
  image: string
  price: number
  description?: string | null
  category?: string | null
}

export interface Adjustment {
  id: number
  sku: string
  qty: number
  amount: number
  createdBy: string | null
  updatedAt: string
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

// Products use keyset pagination (cursor = last sku); null cursor = no more.
export interface ProductPage {
  items: Product[]
  total: number
  nextCursor: string | null
}

export interface ImportResult {
  total: number
  imported: number
  skipped: number
}
