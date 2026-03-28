import { ipcMain } from 'electron'
import Store from 'electron-store'
import type { AppSettings } from '../../shared/types'

const store = new Store<{ settings: AppSettings }>({
  name: 'aibrowser-settings',
  defaults: {
    settings: {
      claudeProvider: 'bedrock',
      claudeApiKey: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
      providerConfigs: {
        brave: { enabled: false, priority: 2, apiKey: '' },
        google: { enabled: false, priority: 3, apiKey: '', cx: '' },
        searxng: { enabled: true, priority: 1, endpoint: 'http://localhost:8080' }
      },
      maxHistoryDays: 90,
      profileUpdateFrequency: 'every_search',
      theme: 'system'
    }
  }
})

export function getSettings(): AppSettings {
  return store.get('settings')
}

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', async (): Promise<AppSettings> => {
    return getSettings()
  })

  ipcMain.handle('settings:update', async (_event, partial: Partial<AppSettings>) => {
    const current = getSettings()
    store.set('settings', { ...current, ...partial })
  })
}
