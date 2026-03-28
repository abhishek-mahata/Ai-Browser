import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getSettings } from '../ipc/settings.ipc'

let supabase: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (supabase) return supabase

  const settings = getSettings()
  if (!settings.supabaseUrl || !settings.supabaseAnonKey) {
    throw new Error('Supabase URL and anon key must be configured in Settings')
  }

  supabase = createClient(settings.supabaseUrl, settings.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  })

  return supabase
}

export function resetSupabase(): void {
  supabase = null
}
