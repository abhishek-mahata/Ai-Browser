export default function ProfilePage() {
  return (
    <div className="p-6">
      <h1 className="mb-4 text-xl font-semibold text-zinc-100">Interest Profile</h1>
      <p className="text-zinc-500">
        Your interest profile will be built automatically as you search. It helps the AI
        personalize your results.
      </p>

      <div className="mt-8 rounded-lg border border-zinc-800 bg-zinc-900 p-8 text-center">
        <p className="text-zinc-600">
          No interests yet. Start searching to build your profile.
        </p>
      </div>
    </div>
  )
}
