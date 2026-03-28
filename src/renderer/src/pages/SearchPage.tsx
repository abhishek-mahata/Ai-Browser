import { useCallback, useState } from 'react'
import { Zap, Brain } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import ResultCard from '../components/ResultCard'
import BrowserView from '../components/BrowserView'
import { useSearchStore } from '../stores/searchStore'

export default function SearchPage() {
  const { results, isSearching, status, quickMode, toggleQuickMode, search } = useSearchStore()
  const [browsingUrl, setBrowsingUrl] = useState<string | null>(null)

  const handleSearch = useCallback(
    (query: string) => {
      setBrowsingUrl(null)
      search(query)
    },
    [search]
  )

  if (browsingUrl) {
    return <BrowserView url={browsingUrl} onClose={() => setBrowsingUrl(null)} />
  }

  return (
    <div className="flex h-full flex-col">
      {/* Search header */}
      <div className="flex flex-col items-center border-b border-zinc-800 px-6 pb-6 pt-12">
        <h1 className="mb-6 text-2xl font-semibold text-zinc-100">AI Browser</h1>
        <SearchBar onSearch={handleSearch} isSearching={isSearching} />

        <div className="mt-3 flex items-center gap-4">
          {/* Quick Mode toggle */}
          <button
            onClick={toggleQuickMode}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              quickMode
                ? 'bg-yellow-500/10 text-yellow-400'
                : 'bg-blue-500/10 text-blue-400'
            }`}
          >
            {quickMode ? <Zap size={12} /> : <Brain size={12} />}
            {quickMode ? 'Quick Mode' : 'AI Mode'}
          </button>

          {status && <p className="text-sm text-zinc-500">{status}</p>}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-auto px-6 py-4">
        {results.length > 0 ? (
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            {results.map((result, i) => (
              <ResultCard
                key={result.id}
                result={result}
                rank={i + 1}
                onNavigate={setBrowsingUrl}
              />
            ))}
          </div>
        ) : (
          !isSearching && (
            <div className="flex h-full items-center justify-center">
              <p className="text-zinc-600">
                Search results will appear here, personalized to your interests.
              </p>
            </div>
          )
        )}
      </div>
    </div>
  )
}
