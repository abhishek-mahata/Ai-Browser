import { BrowserWindow } from 'electron'
import type { SearchResult, SearchOptions } from '../../shared/types'
import type { SearchProvider } from '../search-providers/SearchProvider'
import { BraveAdapter } from '../search-providers/BraveAdapter'
import { GoogleAdapter } from '../search-providers/GoogleAdapter'
import { SearXNGAdapter } from '../search-providers/SearXNGAdapter'
import { CacheService } from './CacheService'
import { getSettings } from '../ipc/settings.ipc'
import { log } from './logger'

const cache = new CacheService()

function sendStatus(status: string, message?: string): void {
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send('search:status', { status, message })
  })
}

function buildProviders(): SearchProvider[] {
  const settings = getSettings()
  const configs = settings.providerConfigs
  const providers: SearchProvider[] = []

  if (configs.brave?.enabled) {
    providers.push(new BraveAdapter(configs.brave.apiKey ?? ''))
  }
  if (configs.google?.enabled) {
    const googleCx = (configs.google as Record<string, unknown>).cx as string ?? ''
    providers.push(new GoogleAdapter(configs.google.apiKey ?? '', googleCx))
  }
  if (configs.searxng?.enabled) {
    providers.push(new SearXNGAdapter(configs.searxng.endpoint ?? 'http://localhost:8080'))
  }

  return providers
}

function deduplicateByUrl(results: SearchResult[]): SearchResult[] {
  const seen = new Map<string, SearchResult>()
  for (const r of results) {
    const normalized = r.url.replace(/\/+$/, '').replace(/^https?:\/\/(www\.)?/, '')
    if (!seen.has(normalized)) {
      seen.set(normalized, r)
    }
  }
  return Array.from(seen.values())
}

export async function executeSearch(
  query: string,
  options: SearchOptions
): Promise<SearchResult[]> {
  const startTime = Date.now()
  log.info('Search', `Query: "${query}"`)

  const providers = buildProviders().filter((p) => p.isAvailable())

  if (providers.length === 0) {
    log.error('Search', 'No search providers configured')
    throw new Error('No search providers configured. Add API keys in Settings.')
  }

  const providerNames = providers.map((p) => p.name)
  log.info('Search', `Providers: ${providerNames.join(', ')}`)

  // Check cache
  const cached = cache.get(query, providerNames)
  if (cached) {
    log.info('Search', `Cache hit — ${cached.length} results (${Date.now() - startTime}ms)`)
    sendStatus('done', `${cached.length} cached results`)
    return cached
  }

  sendStatus('searching')
  log.info('Search', `Fetching from ${providerNames.join(', ')}...`)

  // Fan-out to all providers in parallel
  const settled = await Promise.allSettled(
    providers.map((p) =>
      p.search(query, {
        maxResults: options.maxResults,
        freshness: options.freshness,
        language: options.language
      })
    )
  )

  // Collect results, log failures
  const allResults: SearchResult[] = []
  settled.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      log.info('Search', `${providers[i].name}: ${result.value.length} results`)
      allResults.push(...result.value)
    } else {
      log.error('Search', `${providers[i].name} failed: ${result.reason}`)
    }
  })

  if (allResults.length === 0) {
    log.warn('Search', 'No results found from any provider')
    sendStatus('done', 'No results found')
    return []
  }

  // Deduplicate and sort by raw rank
  const deduped = deduplicateByUrl(allResults)
  deduped.sort((a, b) => a.rawRank - b.rawRank)

  const elapsed = Date.now() - startTime
  log.info('Search', `${allResults.length} raw → ${deduped.length} after dedup (${elapsed}ms)`)

  // Cache for next time
  cache.set(query, providerNames, deduped)

  sendStatus('done', `${deduped.length} results from ${providerNames.join(', ')}`)
  return deduped
}

export function clearSearchCache(): void {
  cache.clear()
}
