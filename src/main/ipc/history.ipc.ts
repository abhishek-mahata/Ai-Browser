import { ipcMain } from 'electron'
import type { SearchHistoryEntry } from '../../shared/types'

export function registerHistoryIpc(): void {
  ipcMain.handle(
    'history:list',
    async (
      _event,
      page: number,
      limit: number
    ): Promise<{ entries: SearchHistoryEntry[]; total: number }> => {
      // TODO Phase 4: Fetch from Supabase
      console.log('History list:', page, limit)
      return { entries: [], total: 0 }
    }
  )

  ipcMain.handle('history:delete', async (_event, id: string) => {
    // TODO Phase 4: Delete from Supabase
    console.log('History delete:', id)
  })

  ipcMain.handle('history:clear', async () => {
    // TODO Phase 4: Clear all history from Supabase
    console.log('History clear')
  })
}
