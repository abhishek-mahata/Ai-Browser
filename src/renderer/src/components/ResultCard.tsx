import { useState } from 'react'
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react'
import type { RankedResult } from '@shared/types'

interface ResultCardProps {
  result: RankedResult
  rank: number
  onNavigate: (url: string) => void
}

function scoreColor(score: number): string {
  if (score >= 0.8) return 'text-green-400 bg-green-400/10'
  if (score >= 0.5) return 'text-yellow-400 bg-yellow-400/10'
  return 'text-zinc-400 bg-zinc-400/10'
}

export default function ResultCard({ result, rank, onNavigate }: ResultCardProps) {
  const [showSummary, setShowSummary] = useState(false)

  const handleClick = () => {
    onNavigate(result.url)
  }

  return (
    <div className="group rounded-lg border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-zinc-600 hover:bg-zinc-800/80">
      <div
        onClick={handleClick}
        className="cursor-pointer"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-xs text-zinc-600">#{rank}</span>
              <h3 className="text-sm font-medium text-blue-400 group-hover:underline">
                {result.title}
              </h3>
            </div>
            <p className="text-xs text-zinc-500">
              {(() => { try { return new URL(result.url).hostname } catch { return result.url } })()}
            </p>
          </div>
          <div
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${scoreColor(result.relevanceScore)}`}
          >
            <Sparkles size={12} />
            {Math.round(result.relevanceScore * 100)}%
          </div>
        </div>

        <p className="mb-2 text-sm leading-relaxed text-zinc-300">{result.snippet}</p>
      </div>

      {/* AI explanation */}
      {result.relevanceExplanation && (
        <p className="mb-2 text-xs italic text-zinc-500">
          <Sparkles size={10} className="mr-1 inline text-blue-400" />
          {result.relevanceExplanation}
        </p>
      )}

      {/* Expandable AI summary */}
      {result.summary && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowSummary(!showSummary)
          }}
          className="mb-1 flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
        >
          {showSummary ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {showSummary ? 'Hide summary' : 'AI Summary'}
        </button>
      )}
      {showSummary && result.summary && (
        <p className="rounded-md bg-blue-500/5 p-2 text-xs leading-relaxed text-zinc-400">
          {result.summary}
        </p>
      )}

      {/* Interest tags */}
      {result.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {result.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs text-blue-400"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
