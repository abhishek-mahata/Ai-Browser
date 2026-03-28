import { create } from 'zustand'
import { getApi } from '../lib/api'
import type { RankedResult } from '@shared/types'

interface SearchStore {
  results: RankedResult[]
  isSearching: boolean
  status: string | null
  lastQuery: string | null
  quickMode: boolean
  toggleQuickMode: () => void
  search: (query: string) => Promise<void>
}

export const useSearchStore = create<SearchStore>((set, get) => ({
  results: [],
  isSearching: false,
  status: null,
  lastQuery: null,
  quickMode: false,

  toggleQuickMode: () => set((s) => ({ quickMode: !s.quickMode })),

  search: async (query) => {
    set({ isSearching: true, status: 'Searching...', lastQuery: query, results: [] })
    try {
      const results = await getApi().invoke('search:execute', query, {
        providers: [],
        maxResults: 20,
        quickMode: get().quickMode
      }) as RankedResult[]
      set({ results, isSearching: false, status: `${results.length} results` })
    } catch (err) {
      set({
        isSearching: false,
        status: `Error: ${(err as Error).message}`
      })
    }
  }
}))

// Deferred listener setup
if (typeof window !== 'undefined' && window.electronAPI) {
  getApi().on('search:results-stream', (results) => {
    useSearchStore.setState({ results: results as RankedResult[] })
  })

  getApi().on('log', (data) => {
    const { level, tag, message } = data as { level: string; tag: string; message: string }
    const styled = `%c[${tag}]%c ${message}`
    const tagStyle = 'color: #60a5fa; font-weight: bold'
    const msgStyle = level === 'error' ? 'color: #f87171' : level === 'warn' ? 'color: #fbbf24' : 'color: #a1a1aa'
    console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](styled, tagStyle, msgStyle)
  })

  getApi().on('search:status', (data) => {
    const { status, message } = data as { status: 'searching' | 'ranking' | 'done'; message?: string }
    const statusMap = {
      searching: 'Searching providers...',
      ranking: 'AI is ranking results...',
      done: message ?? 'Done'
    }
    useSearchStore.setState({ status: statusMap[status] })
  })
}
