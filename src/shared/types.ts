// ============ Search ============

export interface SearchProvider {
  name: string
  search(query: string, options: SearchOptions): Promise<SearchResult[]>
  isAvailable(): Promise<boolean>
}

export interface SearchResult {
  id: string
  title: string
  url: string
  snippet: string
  source: string
  rawRank: number
}

export interface RankedResult extends SearchResult {
  relevanceScore: number
  relevanceExplanation: string
  summary?: string
  tags: string[]
}

export interface SearchOptions {
  providers: string[]
  maxResults: number
  freshness?: 'day' | 'week' | 'month' | 'any'
  language?: string
  quickMode?: boolean
}

// ============ User Profile ============

export interface UserProfile {
  id: string
  interests: InterestCategory[]
  recentTopics: string[]
}

export interface InterestCategory {
  id?: string
  name: string
  weight: number
  keywords: string[]
  source: 'auto' | 'manual'
  lastUpdated: string
}

// ============ History ============

export interface SearchHistoryEntry {
  id: string
  userId: string
  query: string
  providersUsed: string[]
  resultsCount: number
  clickedResults: string[]
  createdAt: string
}

// ============ Settings ============

export interface AppSettings {
  claudeProvider: 'bedrock' | 'apikey'
  claudeApiKey: string
  supabaseUrl: string
  supabaseAnonKey: string
  providerConfigs: Record<string, ProviderConfig>
  maxHistoryDays: number
  profileUpdateFrequency: 'every_search' | 'daily' | 'manual'
  theme: 'light' | 'dark' | 'system'
}

export interface ProviderConfig {
  apiKey?: string
  endpoint?: string
  enabled: boolean
  priority: number
}

// ============ Auth ============

export interface AuthUser {
  id: string
  email: string
  displayName?: string
}

export interface AuthState {
  user: AuthUser | null
  isLoading: boolean
  error: string | null
}
