import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

export default function PublicLayout() {
  const { pathname, hash } = useLocation();

  // Follow #anchors after navigation (e.g. /learn#uplift from a definition popover); otherwise start at the top.
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [pathname, hash]);

  return (
    <div className="pub">
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="pub-nav">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" />RETAIN/IQ</Link>
        <nav aria-label="Site" className="pub-links">
          <a href="/#how">How it works</a>
          <a href="/#segments">The four segments</a>
          <NavLink to="/learn">Learn</NavLink>
        </nav>
        <div className="pub-cta">
          <Link className="btn primary" to="/app">Open RetainIQ</Link>
        </div>
      </header>
      <main id="content"><Outlet /></main>
      <footer className="pub-foot">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" />RETAIN/IQ</Link>
        <p>Churn prediction, offer targeting and campaign planning for subscription businesses. Demo data: the Telco Customer Churn dataset (7,043 customers) with simulated offer effects.</p>
        <nav aria-label="Footer" className="pub-foot-links">
          <Link to="/learn">How RetainIQ works</Link>
          <Link to="/app">Open the app</Link>
        </nav>
      </footer>
    </div>
  );
}
