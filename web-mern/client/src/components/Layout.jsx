import { useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { PageErrorBoundary } from './ui.jsx';
import { useHealth } from '../api/hooks.js';
import { TourProvider, TourButton } from '../tour/Tour.jsx';

const I = {
  grid: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />,
  users: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />,
  sliders: <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />,
  target: <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />,
  chip: <path d="M4 4h16v16H4zM9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />,
};
const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

const LINKS = [
  // [path, full label (sidebar), short label (phone tab bar), icon]
  ['/app', 'Dashboard', 'Home', I.grid],
  ['/app/customers', 'Customers', 'Customers', I.users],
  ['/app/what-if', 'Score / what-if', 'What-if', I.sliders],
  ['/app/planner', 'Campaign planner', 'Planner', I.target],
  ['/app/models', 'Models', 'Models', I.chip],
];

function Status() {
  const { data, isError } = useHealth();
  const row = (name, ok) => (
    <div className="status-row"><span className={`dot ${ok === undefined ? '' : ok ? 'ok' : 'down'}`} aria-hidden="true" />{name}
      <span className="sr-only">{ok ? 'online' : 'offline'}</span></div>
  );
  return (
    <div className="status" aria-label="Service status">
      {row('API', isError ? false : data ? true : undefined)}
      {row('MongoDB', data ? data.mongo === 'ok' : isError ? false : undefined)}
      {row('ML service', data ? data.ml === 'ok' : isError ? false : undefined)}
      {data && <span style={{ color: '#a1a1aa' }}>{data.customers.toLocaleString()} customers</span>}
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // each page opens at the top
  return (
    <TourProvider>
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      {/* Phone-only top bar (the sidebar becomes a bottom tab bar on phones) */}
      <header className="mobile-top">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" />RETAIN/IQ</Link>
      </header>
      <nav className="sidebar" aria-label="Main" data-tour="nav">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" />RETAIN/IQ</Link>
        {LINKS.map(([to, text, short, d]) => (
          <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon d={d} /><span className="nav-full">{text}</span><span className="nav-short" aria-hidden="true">{short}</span>
          </NavLink>
        ))}
        <Link to="/learn" className="nav-learn">How RetainIQ works</Link>
        <Status />
      </nav>
      <main className="main" id="main"><PageErrorBoundary resetKey={pathname}><Outlet /></PageErrorBoundary></main>
      <TourButton />
    </div>
    </TourProvider>
  );
}
