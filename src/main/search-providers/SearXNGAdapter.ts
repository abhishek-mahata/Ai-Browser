import { net } from 'electron'
import { randomUUID } from 'crypto'
import type { SearchResult } from '../../shared/types'
import type { SearchProvider, SearchProviderOptions } from './SearchProvider'

interface SearXNGResult {
  title: string
  url: string
  content: string
}

interface SearXNGResponse {
  results: SearXNGResult[]
}

export class SearXNGAdapter implements SearchProvider {
  readonly name = 'searxng'
  private endpoint: string

  constructor(endpoint: string) {
    this.endpoint = endpoint.replace(/\/+$/, '')
  }

  isAvailable(): boolean {
    return this.endpoint.length > 0
  }

  async search(query: string, options: SearchProviderOptions): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      pageno: '1'
    })

    if (options.freshness && options.freshness !== 'any') {
      const timeMap = { day: 'day', week: 'week', month: 'month' } as const
      params.set('time_range', timeMap[options.freshness])
    }

    const response = await net.fetch(`${this.endpoint}/search?${params}`)

    if (!response.ok) {
      throw new Error(`SearXNG error: ${response.status} ${response.statusText}`)
    }

    const data = (await response.json()) as SearXNGResponse
    const results = data.results?.slice(0, options.maxResults) ?? []

    return results.map((r, i) => ({
      id: randomUUID(),
      title: r.title,
      url: r.url,
      snippet: r.content || '',
      source: 'searxng',
      rawRank: i + 1
    }))
  }
}
