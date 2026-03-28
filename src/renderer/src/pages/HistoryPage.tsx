export default function HistoryPage() {
  return (
    <div className="p-6">
      <h1 className="mb-4 text-xl font-semibold text-zinc-100">Search History</h1>
      <p className="text-zinc-500">Your recent searches will appear here.</p>

      <div className="mt-8 rounded-lg border border-zinc-800 bg-zinc-900 p-8 text-center">
        <p className="text-zinc-600">No search history yet.</p>
      </div>
    </div>
  )
}
