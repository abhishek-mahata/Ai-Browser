import { NavLink } from 'react-router-dom'
import { Search, User, Clock, Settings, LogOut } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

const navItems = [
  { to: '/', icon: Search, label: 'Search' },
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/history', icon: Clock, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' }
]

export default function Sidebar() {
  const { user, logout } = useAuthStore()

  return (
    <aside className="flex w-16 flex-col items-center border-r border-zinc-800 bg-zinc-900 py-4">
      <div className="mb-8 text-lg font-bold text-blue-400">AI</div>

      <nav className="flex flex-1 flex-col gap-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            title={label}
            className={({ isActive }) =>
              `flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`
            }
          >
            <Icon size={20} />
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-zinc-700 text-center text-sm leading-8 text-zinc-300">
          {user?.email?.[0]?.toUpperCase() ?? '?'}
        </div>
        <button
          onClick={logout}
          title="Log out"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-red-400"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  )
}
