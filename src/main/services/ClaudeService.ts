import { net, BrowserWindow } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import type { SearchResult, RankedResult, UserProfile } from '../../shared/types'
import { getSettings } from '../ipc/settings.ipc'
import { log } from './logger'

interface ClaudeConfig {
  baseURL: string
  apiKey: string
  model: string
  isProxy: boolean
}

function loadBedrockConfig(): ClaudeConfig | null {
  try {
    const settingsPath = join(homedir(), '.claude', 'settings.json')
    const raw = readFileSync(settingsPath, 'utf-8')
    const settings = JSON.parse(raw)
    const env = settings.env ?? {}

    const apiKey = env.ANTHROPIC_AUTH_TOKEN ?? env.ANTHROPIC_API_KEY ?? ''
    const baseURL = env.ANTHROPIC_BEDROCK_BASE_URL ?? ''
    const model = env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-20250514'

    if (apiKey && baseURL) {
      return { baseURL, apiKey, model, isProxy: true }
    }
  } catch {
    // settings.json not found or unreadable
  }
  return null
}

function loadConfig(): ClaudeConfig {
  const appSettings = getSettings()

  if (appSettings.claudeProvider === 'apikey') {
    // Direct Anthropic API key from app settings
    if (appSettings.claudeApiKey) {
      return {
        baseURL: 'https://api.anthropic.com',
        apiKey: appSettings.claudeApiKey,
        model: 'claude-sonnet-4-20250514',
        isProxy: false
      }
    }
    throw new Error('Claude API key not configured. Add it in Settings.')
  }

  // Bedrock mode — read from ~/.claude/settings.json
  const bedrock = loadBedrockConfig()
  if (bedrock) return bedrock

  // Fallback: try direct API key even in bedrock mode
  if (appSettings.claudeApiKey) {
    return {
      baseURL: 'https://api.anthropic.com',
      apiKey: appSettings.claudeApiKey,
      model: 'claude-sonnet-4-20250514',
      isProxy: false
    }
  }

  throw new Error('Claude API key not configured. Set up Bedrock in ~/.claude/settings.json or switch to API Key mode in Settings.')
}

interface RankingItem {
  id: string
  relevanceScore: number
  explanation: string
  summary: string
  tags: string[]
}

interface RankingResponse {
  results: RankingItem[]
}

function buildSystemPrompt(profile: UserProfile | null): string {
  let profileContext = 'The user has no interest profile yet. Rank based on general quality and relevance to the query.'

  if (profile && profile.interests.length > 0) {
    const interests = profile.interests
      .sort((a, b) => b.weight - a.weight)
      .map((i) => `- ${i.name} (weight: ${i.weight}, keywords: ${i.keywords.join(', ')})`)
      .join('\n')

    const topics = profile.recentTopics.length > 0
      ? `\nRecent search topics: ${profile.recentTopics.slice(0, 10).join(', ')}`
      : ''

    profileContext = `User interest profile:\n${interests}${topics}`
  }

  return `You are a search result ranking assistant. Your job is to re-rank search results based on the user's interests and the relevance to their query.

${profileContext}

For each result, provide:
1. A relevanceScore from 0.0 to 1.0 (1.0 = extremely relevant to user's interests and query)
2. A brief explanation (1 sentence) of why this result is relevant or not
3. A short summary (1-2 sentences) of what the page contains
4. Tags matching the user's interest categories (empty array if none match)

Respond with valid JSON only. No markdown, no code fences. Use this exact schema:
{"results": [{"id": "...", "relevanceScore": 0.9, "explanation": "...", "summary": "...", "tags": ["..."]}]}`
}

function buildUserMessage(query: string, results: SearchResult[]): string {
  const resultsList = results.map((r, i) => ({
    id: r.id,
    rank: i + 1,
    title: r.title,
    url: r.url,
    snippet: r.snippet,
    source: r.source
  }))

  return JSON.stringify({ query, results: resultsList })
}

async function callClaude(system: string, userMessage: string): Promise<string> {
  const config = loadConfig()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  }

  let url: string
  let body: unknown

  if (config.isProxy) {
    // AWS Bedrock Converse API via proxy: POST {baseURL}/model/{modelId}/converse
    url = `${config.baseURL.replace(/\/+$/, '')}/model/${config.model}/converse`
    headers['Authorization'] = `Bearer ${config.apiKey}`
    body = {
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: userMessage }] }],
      inferenceConfig: { maxTokens: 4096 }
    }
  } else {
    // Direct Anthropic Messages API
    url = `${config.baseURL}/v1/messages`
    headers['x-api-key'] = config.apiKey
    headers['anthropic-version'] = '2023-06-01'
    body = {
      model: config.model,
      max_tokens: 4096,
      system,
      messages: [{ role: 'user', content: userMessage }]
    }
  }

  const response = await net.fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })

  if (!response.ok) {
    const errBody = await response.text()
    throw new Error(`Claude API error ${response.status}: ${errBody}`)
  }

  if (config.isProxy) {
    // Bedrock Converse response format
    const data = await response.json() as {
      output: { message: { content: Array<{ text: string }> } }
    }
    return data.output.message.content.map((c) => c.text).join('')
  } else {
    // Anthropic Messages response format
    const data = await response.json() as { content: Array<{ type: string; text?: string }> }
    return data.content
      .filter((block) => block.type === 'text' && block.text)
      .map((block) => block.text!)
      .join('')
  }
}

export async function rankResults(
  query: string,
  results: SearchResult[],
  profile: UserProfile | null
): Promise<RankedResult[]> {
  if (results.length === 0) return []

  // Rank top 10 via AI, append remaining as unranked
  const toRank = results.slice(0, 10)
  const rest = results.slice(10)

  const config = loadConfig()
  log.info('Claude', `Ranking ${toRank.length} results with ${config.model}...`)
  const rankStart = Date.now()

  const text = await callClaude(
    buildSystemPrompt(profile),
    buildUserMessage(query, toRank)
  )

  const rankElapsed = ((Date.now() - rankStart) / 1000).toFixed(1)
  log.info('Claude', `Response received (${rankElapsed}s, ${text.length} chars)`)

  let ranking: RankingResponse
  try {
    ranking = JSON.parse(text) as RankingResponse
  } catch {
    log.error('Claude', `Failed to parse JSON response (${text.length} chars) — using fallback ranking`)
    return toRank.map((r) => ({
      ...r,
      relevanceScore: 1 - (r.rawRank - 1) * 0.05,
      relevanceExplanation: '',
      tags: []
    }))
  }

  const rankMap = new Map(ranking.results.map((r) => [r.id, r]))

  const ranked: RankedResult[] = toRank.map((r) => {
    const rank = rankMap.get(r.id)
    return {
      ...r,
      relevanceScore: rank?.relevanceScore ?? 0.5,
      relevanceExplanation: rank?.explanation ?? '',
      summary: rank?.summary,
      tags: rank?.tags ?? []
    }
  })

  ranked.sort((a, b) => b.relevanceScore - a.relevanceScore)

  // Log ranked results
  ranked.forEach((r, i) => {
    log.info('Claude', `  #${i + 1} (${Math.round(r.relevanceScore * 100)}%) ${r.title.slice(0, 50)}`)
  })
  log.info('Claude', `Ranking complete — ${ranked.length} ranked, ${rest.length} unranked`)

  // Append unranked results at the end
  const unranked: RankedResult[] = rest.map((r) => ({
    ...r,
    relevanceScore: 0,
    relevanceExplanation: '',
    tags: []
  }))
  const all = [...ranked, ...unranked]

  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send('search:results-stream', all)
  })

  return all
}
