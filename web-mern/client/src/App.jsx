import { Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Customers from './pages/Customers.jsx';
import CustomerDetail from './pages/CustomerDetail.jsx';
import WhatIf from './pages/WhatIf.jsx';
import Planner from './pages/Planner.jsx';
import Models from './pages/Models.jsx';
import { PageHead } from './components/ui.jsx';

const NotFound = () => (
  <><PageHead eyebrow="404" title="Page not found" /><Link className="btn primary" to="/" style={{ alignSelf: 'flex-start' }}>Back to dashboard</Link></>
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="what-if" element={<WhatIf />} />
        <Route path="planner" element={<Planner />} />
        <Route path="models" element={<Models />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
