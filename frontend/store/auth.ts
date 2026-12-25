import { create } from 'zustand'
import { api, getToken, setToken } from '@/lib/api'
import type { User } from '@/lib/types'

interface AuthState {
  user: User | null
  initialized: boolean
  isAdmin: () => boolean
  init: () => Promise<void>
  // login/register rethrow on failure so the form can show the API error.
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  initialized: false,

  isAdmin: () => get().user?.role === 'admin',

  // On app load: if a token exists, validate it by fetching the current user.
  init: async () => {
    if (get().initialized) return
    if (!getToken()) {
      set({ initialized: true })
      return
    }
    try {
      const user = await api.auth.me()
      set({ user, initialized: true })
    } catch {
      setToken(null)
      set({ user: null, initialized: true })
    }
  },

  login: async (email, password) => {
    const res = await api.auth.login(email, password)
    setToken(res.token)
    set({ user: res.user, initialized: true })
  },

  register: async (email, password) => {
    const res = await api.auth.register(email, password)
    setToken(res.token)
    set({ user: res.user, initialized: true })
  },

  logout: () => {
    setToken(null)
    set({ user: null })
  },
}))
