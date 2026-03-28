import { create } from 'zustand'
import { getApi } from '../lib/api'
import type { AuthUser } from '@shared/types'

interface AuthStore {
  user: AuthUser | null
  isLoading: boolean
  error: string | null
  checkSession: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: true,
  error: null,

  checkSession: async () => {
    try {
      const user = await getApi().invoke('auth:get-session') as AuthUser | null
      set({ user, isLoading: false })
    } catch {
      set({ user: null, isLoading: false })
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const user = await getApi().invoke('auth:login', email, password) as AuthUser
      set({ user, isLoading: false })
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false })
    }
  },

  signup: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const user = await getApi().invoke('auth:signup', email, password) as AuthUser
      set({ user, isLoading: false })
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false })
    }
  },

  logout: async () => {
    await getApi().invoke('auth:logout')
    set({ user: null })
  },

  clearError: () => set({ error: null })
}))

// Deferred listener setup — runs once the module is loaded in the renderer
if (typeof window !== 'undefined' && window.electronAPI) {
  getApi().on('auth:state-changed', (user) => {
    useAuthStore.setState({ user: user as AuthUser | null })
  })
}
