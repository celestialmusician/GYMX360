import { Suspense, useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import Sidebar from '@/components/Sidebar.jsx';
import Topbar from '@/components/app/Topbar.jsx';
import CommandSearch from '@/components/app/CommandSearch.jsx';
import ErrorBoundary from '@/components/common/ErrorBoundary.jsx';
import { PageLoader } from '@/components/common/PageLoader.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useApi } from '@/hooks/useApi.js';
import { payments } from '@/services/index.js';
import { NAV } from '@/utils/nav.js';
import '@/components/charts/charts.css';
import '@/styles/app.css';

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const { data: pending } = useApi(async () => (user.role === 'admin' ? (await payments.list()).filter((p) => p.status === 'pending').length : 0));

  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === 'Escape') setMenu(false);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const out = useCallback(() => {
    nav('/login', { replace: true });
    signOut();
  }, [nav, signOut]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <Sidebar role={user.role} open={menu} onClose={() => setMenu(false)} onSignOut={out} pending={pending} />
      <div className="app-main">
        <Topbar user={user} onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} />
        <main id="main" className="page"><ErrorBoundary key={pathname}><Suspense fallback={<PageLoader inline />}><Outlet /></Suspense></ErrorBoundary></main>
      </div>
      <nav className="tabbar" aria-label="Quick links">
        {NAV[user.role].filter((n) => n.tab).map(({ to, text, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end}><span className="tab-ic"><Icon size={21} aria-hidden />{badge && pending > 0 && <i className="dot-n num">{pending}</i>}</span>{text}</NavLink>
        ))}
      </nav>
      {search && <CommandSearch role={user.role} onClose={() => setSearch(false)} />}
    </div>
  );
}
