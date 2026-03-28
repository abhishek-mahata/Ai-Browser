import { ipcMain } from 'electron'
import type { UserProfile, InterestCategory } from '../../shared/types'

export function registerProfileIpc(): void {
  ipcMain.handle('profile:get', async (): Promise<UserProfile | null> => {
    // TODO Phase 4: Fetch from Supabase
    return null
  })

  ipcMain.handle('profile:update-interest', async (_event, interest: InterestCategory) => {
    // TODO Phase 4: Upsert in Supabase
    console.log('Update interest:', interest)
  })

  ipcMain.handle('profile:delete-interest', async (_event, categoryName: string) => {
    // TODO Phase 4: Delete from Supabase
    console.log('Delete interest:', categoryName)
  })

  ipcMain.handle('profile:rebuild', async (): Promise<UserProfile> => {
    // TODO Phase 4: Rebuild via Claude
    return { id: '', interests: [], recentTopics: [] }
  })
}
