import { FolderKanban, LayoutDashboard, LogOut, Menu, ScrollText, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/audit-logs', label: 'Audit log', icon: ScrollText },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
];

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-touch items-center gap-3 rounded px-3 text-base transition-colors md:min-h-0 md:py-2 md:text-sm ${
                isActive
                  ? 'bg-accent-50 font-medium text-accent-800'
                  : 'text-ink-700 hover:bg-ink-100 hover:text-ink-900'
              }`
            }
          >
            <Icon aria-hidden className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const signOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen md:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>

      {/* Phone and tablet: top bar with a disclosure menu */}
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white md:hidden">
        <div className="flex items-center justify-between px-4 py-1">
          <Logo />
          <button
            type="button"
            className="icon-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden className="h-6 w-6" /> : <Menu aria-hidden className="h-6 w-6" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" aria-label="Main" className="border-t border-ink-200 px-4 pb-4 pt-2">
            <NavItems onNavigate={() => setMenuOpen(false)} />
            <button type="button" onClick={signOut} className="btn-ghost mt-2 w-full justify-start px-3">
              <LogOut aria-hidden className="h-4 w-4" />
              Sign out
            </button>
          </nav>
        )}
      </header>

      {/* Desktop: fixed sidebar */}
      <aside className="hidden w-sidebar shrink-0 border-r border-ink-200 bg-white md:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="px-6 py-6">
            <Logo />
          </div>
          <nav aria-label="Main" className="flex-1 px-3">
            <NavItems />
          </nav>
          <div className="border-t border-ink-200 p-3">
            <button type="button" onClick={signOut} className="btn-ghost w-full justify-start px-3">
              <LogOut aria-hidden className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main id="main" className="min-w-0 flex-1">
        <div className="mx-auto max-w-page px-4 py-8 md:px-8 md:py-12">{children}</div>
      </main>
    </div>
  );
}
