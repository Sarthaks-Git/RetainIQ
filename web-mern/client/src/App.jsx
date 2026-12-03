import { lazy, Suspense } from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Customers from './pages/Customers.jsx';
import CustomerDetail from './pages/CustomerDetail.jsx';
import WhatIf from './pages/WhatIf.jsx';
import Planner from './pages/Planner.jsx';
import Models from './pages/Models.jsx';
import PublicLayout from './pages/public/PublicLayout.jsx';
import Landing from './pages/public/Landing.jsx';
import { PageHead } from './components/ui.jsx';

const Learn = lazy(() => import('./pages/public/Learn.jsx'));

const NotFound = ({ home = '/app' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
    <PageHead eyebrow="404" title="Page not found" />
    <Link className="btn primary" to={home} style={{ alignSelf: 'flex-start' }}>Go back</Link>
  </div>
);

/** Old links from before the landing page (/customers, /planner…) still work. */
function LegacyRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate to={`/app${pathname}${search}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="learn" element={<Suspense fallback={null}><Learn /></Suspense>} />
        <Route path="*" element={<div className="pub-section"><NotFound home="/" /></div>} />
      </Route>

      <Route path="app" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="what-if" element={<WhatIf />} />
        <Route path="planner" element={<Planner />} />
        <Route path="models" element={<Models />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {['customers', 'customers/:id', 'what-if', 'planner', 'models'].map((p) => <Route key={p} path={p} element={<LegacyRedirect />} />)}
    </Routes>
  );
}
