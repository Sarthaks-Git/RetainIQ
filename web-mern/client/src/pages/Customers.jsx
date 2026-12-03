import { useSearchParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useCustomers } from '../api/hooks.js';
import { PageHead, Tile, SegmentBadge, ActionBadge, ErrorBox, Empty, SplitToggle } from '../components/ui.jsx';
import { money, pct, signed, num } from '../utils/format.js';
import { Select } from '../components/Select.jsx';
import { PageIntro } from '../learn/PageIntro.jsx';
import { Term } from '../learn/Term.jsx';

const FILTERS = {
  segment: ['Persuadable', 'Sure Thing', 'Sleeping Dog', 'Lost Cause'],
  action: ['Targeted', 'Discount', 'Call', 'Loyalty perk', 'No action', 'Do not contact'],
  risk: ['High', 'Medium', 'Low'],
  contract: ['Month-to-month', 'One year', 'Two year'],
};
const COLS = [['id', 'Customer'], ['churn_prob', 'Churn risk'], ['clv', 'CLV'], ['uplift', 'Uplift'], [null, 'Segment'], [null, 'Action'], [null, 'Top reason'], ['exp_net', 'Exp. net']];

export default function Customers() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const params = {
    split: sp.get('split') || 'test', segment: sp.get('segment') || '', action: sp.get('action') || '', risk: sp.get('risk') || '',
    contract: sp.get('contract') || '', search: sp.get('search') || '', sort: sp.get('sort') || 'exp_net',
    order: sp.get('order') || 'desc', page: Number(sp.get('page') || 1), limit: 20,
  };
  // URL is the single source of truth for filters, so links like /customers?action=Targeted work and back/forward behaves.
  const set = (patch) => {
    const next = { ...params, page: 1, ...patch };
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== '' && v != null && k !== 'limit'));
    setSp(clean, { replace: true });
  };
  const [search, setSearch] = useState(params.search);
  useEffect(() => { const t = setTimeout(() => search !== params.search && set({ search }), 300); return () => clearTimeout(t); }, [search]); // eslint-disable-line

  const { data, isFetching, error, refetch } = useCustomers(params);
  const sortBy = (key) => set({ sort: key, order: params.sort === key && params.order === 'desc' ? 'asc' : 'desc' });

  return (
    <>
      <PageHead eyebrow="Ranked by expected net value" title="Customers">
        <SplitToggle value={params.split === 'all' ? 'all' : 'test'} onChange={(v) => set({ split: v })} />
      </PageHead>
      <PageIntro page="customers" />

      <Tile data-tour="filters">
        <div className="filters">
          <label className="field">Search ID
            <input type="search" placeholder="e.g. 2254" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          {Object.entries(FILTERS).map(([k, opts]) => (
            <label className="field" key={k}>{k[0].toUpperCase() + k.slice(1)}
              <Select value={params[k]} onChange={(v) => set({ [k]: v })}
                options={[{ value: '', label: 'All' }, ...opts.map((o) => ({ value: o, label: o === 'Targeted' ? 'Any offer (targeted)' : o }))]} />
            </label>
          ))}
          {/* Phones hide the table headers, so sorting moves into this dropdown (hidden on larger screens). */}
          <label className="field mobile-only" data-tour="sort">Sort by
            <Select value={`${params.sort}:${params.order}`} onChange={(v) => { const [sort, order] = v.split(':'); set({ sort, order }); }}
              options={[
                { value: 'exp_net:desc', label: 'Expected net ↓' }, { value: 'churn_prob:desc', label: 'Churn risk ↓' },
                { value: 'clv:desc', label: 'Lifetime value ↓' }, { value: 'uplift:desc', label: 'Uplift ↓' },
                { value: 'uplift:asc', label: 'Uplift ↑ (backfires first)' }, { value: 'id:asc', label: 'Customer ID A→Z' },
              ]} />
          </label>
          <button type="button" className="btn" onClick={() => { setSearch(''); setSp({}, { replace: true }); }}>Reset</button>
        </div>
      </Tile>

      {error && <ErrorBox error={error} retry={refetch} />}
      {data && (
        <Tile className="busy-dim" aria-busy={isFetching}>
          <div className="tile-head">
            <h2 className="tile-title">{num(data.total)} customers</h2>
            <span className="note col-key">Columns: <Term k="churn-risk">churn risk</Term>, <Term k="clv">CLV</Term>, <Term k="uplift">uplift</Term>, <Term k="expected-net">exp. net</Term>{isFetching && ' · updating…'}</span>
          </div>
          {data.items.length === 0 ? <Empty>No customers match these filters.</Empty> : (
            <div className="table-wrap">
              <table className="data cards">
                <thead>
                  <tr data-tour="table-head">
                    {COLS.map(([key, text]) => (
                      <th key={text} className={['clv', 'exp_net', 'churn_prob', 'uplift'].includes(key) ? 'num' : ''}
                        aria-sort={params.sort === key ? (params.order === 'asc' ? 'ascending' : 'descending') : undefined}>
                        {key ? <button className="th-btn" onClick={() => sortBy(key)}>{text}{params.sort === key ? (params.order === 'asc' ? ' ↑' : ' ↓') : ''}</button> : text}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c, i) => (
                    <tr key={c.customerId} data-tour={i === 0 ? 'first-row' : undefined} className="clickable" onClick={() => navigate(`/app/customers/${c.customerId}`)}>
                      <td className="c-id"><a href={`/app/customers/${c.customerId}`} onClick={(e) => { e.preventDefault(); navigate(`/app/customers/${c.customerId}`); }}><b>{c.customerId}</b></a>
                        <div className="note">{c.features.contract} · {c.features.tenure_months} mo</div></td>
                      <td className={`num c-churn risk-${c.score.risk_level}`} data-label="Churn">{pct(c.score.churn_prob, 0)}</td>
                      <td className="num c-clv" data-label="CLV">{money(c.score.clv)}</td>
                      <td className="num c-upl" data-label="Uplift">{signed(c.score.uplift)}</td>
                      <td className="c-seg"><SegmentBadge segment={c.decision.segment} /></td>
                      <td className="c-act"><ActionBadge action={c.decision.action} /></td>
                      <td className="note c-reason">{c.reasons?.[0] ? `${c.reasons[0].feature.replace(/_/g, ' ')} = ${c.reasons[0].value}` : '–'}</td>
                      <td className="num c-net"><b>{c.decision.exp_net ? money(c.decision.exp_net) : '–'}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="pager" data-tour="pager">
            <span className="muted">Page {data.page} of {Math.max(1, data.pages)}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" disabled={data.page <= 1} onClick={() => set({ page: data.page - 1 })}>← Prev</button>
              <button className="btn" disabled={data.page >= data.pages} onClick={() => set({ page: data.page + 1 })}>Next →</button>
            </div>
          </div>
        </Tile>
      )}
    </>
  );
}
