import type {
  SearchOptions,
  RankedResult,
  SearchHistoryEntry,
  UserProfile,
  InterestCategory,
  AppSettings,
  AuthUser
} from './types'

// Type-safe IPC channel definitions
// invoke = renderer calls main (request/response)
// on = main pushes to renderer (events)

export interface IpcInvokeChannels {
  // Search
  'search:execute': {
    args: [query: string, options: SearchOptions]
    return: RankedResult[]
  }
  'search:cancel': {
    args: []
    return: void
  }

  // History
  'history:list': {
    args: [page: number, limit: number]
    return: { entries: SearchHistoryEntry[]; total: number }
  }
  'history:delete': {
    args: [id: string]
    return: void
  }
  'history:clear': {
    args: []
    return: void
  }

  // Profile
  'profile:get': {
    args: []
    return: UserProfile | null
  }
  'profile:update-interest': {
    args: [interest: InterestCategory]
    return: void
  }
  'profile:delete-interest': {
    args: [categoryName: string]
    return: void
  }
  'profile:rebuild': {
    args: []
    return: UserProfile
  }

  // Auth
  'auth:login': {
    args: [email: string, password: string]
    return: AuthUser
  }
  'auth:signup': {
    args: [email: string, password: string]
    return: AuthUser
  }
  'auth:logout': {
    args: []
    return: void
  }
  'auth:get-session': {
    args: []
    return: AuthUser | null
  }

  // Settings
  'settings:get': {
    args: []
    return: AppSettings
  }
  'settings:update': {
    args: [settings: Partial<AppSettings>]
    return: void
  }
}

export interface IpcEventChannels {
  'search:results-stream': RankedResult[]
  'search:status': { status: 'searching' | 'ranking' | 'done'; message?: string }
  'auth:state-changed': AuthUser | null
  'log': { level: 'info' | 'warn' | 'error'; tag: string; message: string }
}
