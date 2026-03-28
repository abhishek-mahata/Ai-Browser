import type { SearchResult } from '../../shared/types'

export interface SearchProviderOptions {
  maxResults: number
  freshness?: 'day' | 'week' | 'month' | 'any'
  language?: string
}

export interface SearchProvider {
  readonly name: string
  search(query: string, options: SearchProviderOptions): Promise<SearchResult[]>
  isAvailable(): boolean
}
