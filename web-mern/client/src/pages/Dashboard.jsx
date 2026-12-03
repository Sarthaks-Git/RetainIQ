import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDashboard } from '../api/hooks.js';
import { PageHead, Tile, Kpi, SplitToggle, Loading, ErrorBox, ActionBadge } from '../components/ui.jsx';
import { DecileChart, SegmentDonut, PolicyBars, BarList } from '../components/charts.jsx';
import { AnimatedNumber } from '../components/motion.jsx';
import { money, pct, num, signed } from '../utils/format.js';
import { PageIntro } from '../learn/PageIntro.jsx';
import { Term } from '../learn/Term.jsx';

const ACTION_ORDER = ['No action', 'Discount', 'Call', 'Loyalty perk', 'Do not contact']; // fixed rows: no layout shift between splits

export default function Dashboard() {
  const [split, setSplit] = useState('test');
  const { data, isLoading, isPlaceholderData, isFetching, error, refetch } = useDashboard(split);

  return (
    <>
      <PageHead eyebrow={split === 'test' ? 'Test set · customers the models never saw' : 'All 7,043 customers'} title="Who to save, and how.">
        <span data-tour="split"><SplitToggle value={split} onChange={setSplit} /></span>
        <Link className="btn primary" to="/app/customers?action=Targeted">View action list</Link>
      </PageHead>
      <PageIntro page="dashboard" />

      {isLoading && <Loading />}
      {error && <ErrorBox error={error} retry={refetch} />}
      {data && <DashboardBody d={data} busy={isPlaceholderData && isFetching} />}
    </>
  );
}

function DashboardBody({ d, busy }) {
  const k = d.kpis;
  const ours = d.policies.find((p) => p.policy.startsWith('RetainIQ'));
  const blanket = d.policies.find((p) => p.policy.startsWith('Blanket'));
  return (
    <div className="bento busy-dim" aria-busy={busy}>
      <Tile className="dark span-2 row-2" title={<><Term k="expected-net">Expected net value</Term> of the campaign</>} data-tour="hero">
        <span className="kpi-value xl"><AnimatedNumber value={k.expectedNet} format={money} /></span>
        <span className="muted">
          <AnimatedNumber value={k.targeted} format={num} /> customers · <AnimatedNumber value={k.spend} format={money} /> spend · <Term k="roi">ROI</Term> <AnimatedNumber value={k.roi} format={(v) => v.toFixed(1)} />×
        </span>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }} data-tour="decile">
          <span className="kpi-label" style={{ color: '#d4d4d8' }}>True offer effect by predicted-<Term k="uplift">uplift</Term> <Term k="decile">decile</Term></span>
          <DecileChart deciles={d.deciles} dark height={110} />
          <div className="legend" style={{ color: '#d4d4d8' }}>
            <span><i style={{ background: 'var(--accent)' }} />offer helps</span>
            <span><i style={{ background: '#6b6b73' }} />offer backfires: leave alone</span>
          </div>
        </div>
      </Tile>

      <Kpi data-tour="kpi" label={<Term k="churn">Predicted churn</Term>} num={k.predictedChurnRate} format={(v) => pct(v)} sub={k.actualChurnRate != null ? `actual ${pct(k.actualChurnRate)}` : null} />
      <Kpi data-tour="kpi" label={<Term k="revenue-at-risk">Revenue at risk</Term>} num={k.revenueAtRisk} format={(v) => money(v, { compact: true })} sub="lifetime value × churn risk" />

      <Tile data-tour="segments" className="span-2" title={<Term k="segments">Customer segments</Term>} aside="hover to focus a segment">
        <SegmentDonut segments={d.segments} />
      </Tile>

      <Tile data-tour="policies" className="span-2" title="Three ways to spend the budget" aside="net value on simulated true effects">
        <PolicyBars policies={d.policies} />
        <p className="note" style={{ margin: 0 }}>
          RetainIQ: ROI {ours.roi.toFixed(0)}× and {ours.sleepingDogsHit} customers harmed, vs ROI {blanket.roi.toFixed(0)}× and {blanket.sleepingDogsHit} harmed for a blanket discount.
        </p>
      </Tile>

      <Tile data-tour="actions" className="span-2 row-2" title="Act on these first" aside={<Link to="/app/customers?action=Targeted">View all {num(k.targeted)} →</Link>}>
        <div className="ranklist">
          {d.top.slice(0, 6).map((c, i) => (
            <Link key={c.customerId} to={`/app/customers/${c.customerId}`} className="rank-row" style={{ animation: 'fade-in 260ms var(--ease-out) both' }}>
              <span className="mono muted">{String(i + 1).padStart(2, '0')}</span>
              <b>{c.customerId}</b>
              <span className="muted">{pct(c.churn_prob, 0)} risk · uplift {signed(c.uplift)}</span>
              <ActionBadge action={c.action} />
              <b className="mono" style={{ textAlign: 'right' }}>{money(c.exp_net)}</b>
            </Link>
          ))}
        </div>
      </Tile>

      <Tile className="accent" title="Targeted">
        <span className="kpi-value"><AnimatedNumber value={k.targeted} format={num} /></span>
        <span className="kpi-sub">{pct(k.targeted / k.customers, 0)} of customers</span>
      </Tile>

      <Tile title="Recommended actions">
        <BarList items={ACTION_ORDER.map((a) => ({
          label: a, value: d.actions[a] || 0, tone: a === 'No action' ? 'grey' : a === 'Do not contact' ? '' : 'accent' }))} />
      </Tile>
    </div>
  );
}
