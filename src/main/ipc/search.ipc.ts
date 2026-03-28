import { ipcMain, BrowserWindow } from 'electron'
import type { SearchOptions, RankedResult, SearchResult } from '../../shared/types'
import { executeSearch } from '../services/SearchOrchestrator'
import { rankResults } from '../services/ClaudeService'
import { getSettings } from './settings.ipc'

function sendStatus(status: string, message?: string): void {
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send('search:status', { status, message })
  })
}

function toBasicRankedResults(results: SearchResult[]): RankedResult[] {
  return results.map((r) => ({
    ...r,
    relevanceScore: 1 - (r.rawRank - 1) * 0.05,
    relevanceExplanation: '',
    tags: []
  }))
}

export function registerSearchIpc(): void {
  ipcMain.handle(
    'search:execute',
    async (_event, query: string, options: SearchOptions): Promise<RankedResult[]> => {
      const results = await executeSearch(query, options)

      // Skip AI ranking if quick mode
      if (options.quickMode) {
        return toBasicRankedResults(results)
      }

      // AI re-ranking via Claude
      try {
        sendStatus('ranking')
        const ranked = await rankResults(query, results, null) // profile comes in Phase 4
        return ranked
      } catch (err) {
        console.error('Claude ranking failed, returning raw results:', err)
        return toBasicRankedResults(results)
      }
    }
  )

  ipcMain.handle('search:cancel', async () => {
    // TODO: implement AbortController-based cancellation
  })
}
