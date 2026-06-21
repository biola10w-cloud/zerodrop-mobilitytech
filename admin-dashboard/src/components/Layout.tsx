import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/ops-map', label: 'Ops map' },
  { to: '/cities', label: 'Cities & pricing' },
  { to: '/quality', label: 'Quality control' },
  { to: '/disputes', label: 'Disputes' },
];

export default function Layout() {
  const { user, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const logout = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <div className="flex h-screen">
      <aside className="flex w-64 flex-col justify-between bg-ink px-5 py-6">
        <div>
          <div className="mb-10 flex items-center gap-2 px-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rust" />
            <span className="font-display text-lg font-bold tracking-tight text-white">ZeroDrop Ops</span>
          </div>

          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'bg-teal text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <p className="px-1 text-sm font-medium text-white">{user?.fullName}</p>
          <p className="px-1 text-xs text-slate-400">{user?.email}</p>
          <button
            onClick={logout}
            className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-sand">
        <Outlet />
      </main>
    </div>
  );
}
