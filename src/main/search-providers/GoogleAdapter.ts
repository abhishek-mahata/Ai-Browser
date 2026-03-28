import { net } from 'electron'
import { randomUUID } from 'crypto'
import type { SearchResult } from '../../shared/types'
import type { SearchProvider, SearchProviderOptions } from './SearchProvider'

interface GoogleSearchItem {
  title: string
  link: string
  snippet: string
}

interface GoogleSearchResponse {
  items?: GoogleSearchItem[]
}

export class GoogleAdapter implements SearchProvider {
  readonly name = 'google'
  private apiKey: string
  private cx: string

  constructor(apiKey: string, cx: string) {
    this.apiKey = apiKey
    this.cx = cx
  }

  isAvailable(): boolean {
    return this.apiKey.length > 0 && this.cx.length > 0
  }

  async search(query: string, options: SearchProviderOptions): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      key: this.apiKey,
      cx: this.cx,
      q: query,
      num: String(Math.min(options.maxResults, 10)) // Google max is 10 per request
    })

    if (options.freshness && options.freshness !== 'any') {
      const dateMap = { day: 'd1', week: 'w1', month: 'm1' } as const
      params.set('dateRestrict', dateMap[options.freshness])
    }

    const response = await net.fetch(
      `https://www.googleapis.com/customsearch/v1?${params}`
    )

    if (!response.ok) {
      throw new Error(`Google Search API error: ${response.status} ${response.statusText}`)
    }

    const data = (await response.json()) as GoogleSearchResponse
    const items = data.items ?? []

    return items.map((item, i) => ({
      id: randomUUID(),
      title: item.title,
      url: item.link,
      snippet: item.snippet,
      source: 'google',
      rawRank: i + 1
    }))
  }
}
