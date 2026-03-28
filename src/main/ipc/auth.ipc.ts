import { ipcMain, BrowserWindow } from 'electron'
import type { AuthUser } from '../../shared/types'
import { getSupabase } from '../db/supabase'

export function registerAuthIpc(): void {
  ipcMain.handle(
    'auth:login',
    async (_event, email: string, password: string): Promise<AuthUser> => {
      const supabase = getSupabase()
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)

      const user: AuthUser = {
        id: data.user.id,
        email: data.user.email!,
        displayName: data.user.user_metadata?.display_name
      }

      // Notify renderer of auth state change
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send('auth:state-changed', user)
      })

      return user
    }
  )

  ipcMain.handle(
    'auth:signup',
    async (_event, email: string, password: string): Promise<AuthUser> => {
      const supabase = getSupabase()
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw new Error(error.message)
      if (!data.user) throw new Error('Signup failed')

      const user: AuthUser = {
        id: data.user.id,
        email: data.user.email!,
        displayName: data.user.user_metadata?.display_name
      }

      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send('auth:state-changed', user)
      })

      return user
    }
  )

  ipcMain.handle('auth:logout', async () => {
    const supabase = getSupabase()
    await supabase.auth.signOut()

    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send('auth:state-changed', null)
    })
  })

  ipcMain.handle('auth:get-session', async (): Promise<AuthUser | null> => {
    try {
      const supabase = getSupabase()
      const {
        data: { session }
      } = await supabase.auth.getSession()

      if (!session?.user) return null

      return {
        id: session.user.id,
        email: session.user.email!,
        displayName: session.user.user_metadata?.display_name
      }
    } catch {
      // Supabase not configured yet — return no session
      return null
    }
  })
}
