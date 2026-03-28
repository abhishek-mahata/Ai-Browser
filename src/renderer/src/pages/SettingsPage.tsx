import { useState, useEffect } from 'react'
import { Save, Eye, EyeOff } from 'lucide-react'
import { getApi } from '../lib/api'
import type { AppSettings } from '@shared/types'

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [showKeys, setShowKeys] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getApi().invoke('settings:get').then(setSettings)
  }, [])

  const handleSave = async () => {
    if (!settings) return
    await getApi().invoke('settings:update', settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!settings) return <div className="p-6 text-zinc-500">Loading settings...</div>

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-zinc-100">Settings</h1>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-500"
        >
          <Save size={16} />
          {saved ? 'Saved!' : 'Save'}
        </button>
      </div>

      <div className="max-w-xl space-y-6">
        {/* Claude AI Provider */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-300">Claude AI Provider</h2>
            <button
              onClick={() => setShowKeys(!showKeys)}
              className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"
            >
              {showKeys ? <EyeOff size={14} /> : <Eye size={14} />}
              {showKeys ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2">
              {(['bedrock', 'apikey'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setSettings({ ...settings, claudeProvider: mode })}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    settings.claudeProvider === mode
                      ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                      : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  {mode === 'bedrock' ? 'Bedrock Proxy' : 'API Key'}
                </button>
              ))}
            </div>

            {settings.claudeProvider === 'bedrock' ? (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
                <p className="text-xs text-zinc-500">
                  Auto-detected from <code className="text-zinc-400">~/.claude/settings.json</code>
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  Uses ANTHROPIC_BEDROCK_BASE_URL, ANTHROPIC_AUTH_TOKEN, and ANTHROPIC_MODEL from your Claude settings.
                </p>
              </div>
            ) : (
              <Field
                label="Anthropic API Key"
                value={settings.claudeApiKey}
                secret={!showKeys}
                onChange={(v) => setSettings({ ...settings, claudeApiKey: v })}
              />
            )}
          </div>
        </section>

        {/* Other Keys */}
        <section>
          <h2 className="mb-3 text-sm font-medium text-zinc-300">Database</h2>
          <div className="space-y-3">
            <Field
              label="Supabase URL"
              value={settings.supabaseUrl}
              onChange={(v) => setSettings({ ...settings, supabaseUrl: v })}
            />
            <Field
              label="Supabase Anon Key"
              value={settings.supabaseAnonKey}
              secret={!showKeys}
              onChange={(v) => setSettings({ ...settings, supabaseAnonKey: v })}
            />
          </div>
        </section>

        {/* Search Providers */}
        <section>
          <h2 className="mb-3 text-sm font-medium text-zinc-300">Search Providers</h2>
          <div className="space-y-4">
            {Object.entries(settings.providerConfigs).map(([name, config]) => {
              const extended = config as Record<string, unknown>
              const updateProvider = (patch: Record<string, unknown>) =>
                setSettings({
                  ...settings,
                  providerConfigs: {
                    ...settings.providerConfigs,
                    [name]: { ...config, ...patch }
                  }
                })

              return (
                <div
                  key={name}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-medium capitalize text-zinc-300">{name}</span>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={config.enabled}
                        onChange={(e) => updateProvider({ enabled: e.target.checked })}
                        className="peer sr-only"
                      />
                      <div className="h-5 w-9 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-zinc-400 after:transition-all peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:bg-white"></div>
                    </label>
                  </div>

                  {config.enabled && (
                    <div className="space-y-2">
                      {name === 'brave' && (
                        <Field
                          label="Brave API Key"
                          value={(extended.apiKey as string) ?? ''}
                          secret={!showKeys}
                          onChange={(v) => updateProvider({ apiKey: v })}
                        />
                      )}
                      {name === 'google' && (
                        <>
                          <Field
                            label="Google API Key"
                            value={(extended.apiKey as string) ?? ''}
                            secret={!showKeys}
                            onChange={(v) => updateProvider({ apiKey: v })}
                          />
                          <Field
                            label="Custom Search Engine ID (cx)"
                            value={(extended.cx as string) ?? ''}
                            onChange={(v) => updateProvider({ cx: v })}
                          />
                        </>
                      )}
                      {name === 'searxng' && (
                        <Field
                          label="SearXNG Endpoint"
                          value={(extended.endpoint as string) ?? 'http://localhost:8080'}
                          onChange={(v) => updateProvider({ endpoint: v })}
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Theme */}
        <section>
          <h2 className="mb-3 text-sm font-medium text-zinc-300">Appearance</h2>
          <select
            value={settings.theme}
            onChange={(e) =>
              setSettings({ ...settings, theme: e.target.value as AppSettings['theme'] })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300"
          >
            <option value="system">System</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </section>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  secret,
  onChange
}: {
  label: string
  value: string
  secret?: boolean
  onChange: (v: string) => void
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-zinc-500">{label}</label>
      <input
        type={secret ? 'password' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300 focus:border-blue-500 focus:outline-none"
      />
    </div>
  )
}
