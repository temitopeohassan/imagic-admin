import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import logo from '../logo.png';

const NAV = [
  ['/', 'Overview', true],
  ['/quotes', 'Quote requests'],
  ['/clients', 'Clients'],
  ['/projects', 'Projects'],
  ['/invoices', 'Invoices'],
  ['/settings', 'Services & types'],
];

export default function Layout() {
  const { account, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar-top">
          <img src={logo} alt="iMagic Studio" className="sidebar-logo" />
          <button className="sidebar-toggle" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? '✕' : '☰'}
          </button>
        </div>
        <div className="sidebar-body">
          <div className="sidebar-company">
            <span className="eyebrow eyebrow--on-ink">Admin</span>
            <strong>Studio admin</strong>
          </div>
          <nav className="sidebar-nav">
            {NAV.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end}>{label}</NavLink>
            ))}
          </nav>
          <div className="sidebar-user">
            <span>{account.user.name}</span>
            <span className="sidebar-email">{account.user.email}</span>
            <button className="btn btn--ghost-on-ink btn--sm" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
