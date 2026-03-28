import { createHash } from 'crypto'
import type { SearchResult } from '../../shared/types'

interface CacheEntry {
  results: SearchResult[]
  expiresAt: number
}

const DEFAULT_TTL_MS = 60 * 60 * 1000 // 1 hour

export class CacheService {
  private cache = new Map<string, CacheEntry>()
  private maxEntries: number
  private ttlMs: number

  constructor(maxEntries = 200, ttlMs = DEFAULT_TTL_MS) {
    this.maxEntries = maxEntries
    this.ttlMs = ttlMs
  }

  private makeKey(query: string, providers: string[]): string {
    const raw = `${query.toLowerCase().trim()}|${providers.sort().join(',')}`
    return createHash('sha256').update(raw).digest('hex').slice(0, 16)
  }

  get(query: string, providers: string[]): SearchResult[] | null {
    const key = this.makeKey(query, providers)
    const entry = this.cache.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }
    return entry.results
  }

  set(query: string, providers: string[], results: SearchResult[]): void {
    // Evict oldest entries if at capacity
    if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value
      if (oldest) this.cache.delete(oldest)
    }

    const key = this.makeKey(query, providers)
    this.cache.set(key, {
      results,
      expiresAt: Date.now() + this.ttlMs
    })
  }

  clear(): void {
    this.cache.clear()
  }
}
