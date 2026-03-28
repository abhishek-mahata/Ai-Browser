import { net } from 'electron'
import { randomUUID } from 'crypto'
import type { SearchResult } from '../../shared/types'
import type { SearchProvider, SearchProviderOptions } from './SearchProvider'

interface BraveWebResult {
  title: string
  url: string
  description: string
}

interface BraveSearchResponse {
  web?: { results: BraveWebResult[] }
}

export class BraveAdapter implements SearchProvider {
  readonly name = 'brave'
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  isAvailable(): boolean {
    return this.apiKey.length > 0
  }

  async search(query: string, options: SearchProviderOptions): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      q: query,
      count: String(Math.min(options.maxResults, 20))
    })

    if (options.freshness && options.freshness !== 'any') {
      const freshnessMap = { day: 'pd', week: 'pw', month: 'pm' } as const
      params.set('freshness', freshnessMap[options.freshness])
    }

    const response = await net.fetch(
      `https://api.search.brave.com/res/v1/web/search?${params}`,
      {
        headers: {
          'Accept': 'application/json',
          'Accept-Encoding': 'gzip',
          'X-Subscription-Token': this.apiKey
        }
      }
    )

    if (!response.ok) {
      throw new Error(`Brave Search API error: ${response.status} ${response.statusText}`)
    }

    const data = (await response.json()) as BraveSearchResponse
    const results = data.web?.results ?? []

    return results.map((r, i) => ({
      id: randomUUID(),
      title: r.title,
      url: r.url,
      snippet: r.description,
      source: 'brave',
      rawRank: i + 1
    }))
  }
}
