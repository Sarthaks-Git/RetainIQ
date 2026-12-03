import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { usePlanner } from '../api/hooks.js';
import { PageHead, Tile, Kpi, SplitToggle, ErrorBox, Loading, ActionBadge } from '../components/ui.jsx';
import { SegmentDonut, PolicyBars, BarList } from '../components/charts.jsx';
import { money, pct, signed, num } from '../utils/format.js';
import { useSticky } from '../components/motion.jsx';
import { PageIntro } from '../learn/PageIntro.jsx';
import { Term } from '../learn/Term.jsx';

const DEFAULTS = { split: 'test', costs: { Discount: 15, Call: 5, 'Loyalty perk': 8 }, topShare: 0.2, dogShare: 0.07, churnHigh: 0.5, budget: '' };

export default function Planner() {
  const [p, setP] = useState(DEFAULTS);
  const run = usePlanner();
  const timer = useRef();
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => run.mutate({ ...p, budget: p.budget === '' ? null : Number(p.budget) }), 300);
    return () => clearTimeout(timer.current);
  }, [p]); // eslint-disable-line

  const setCost = (k, v) => setP((s) => ({ ...s, costs: { ...s.costs, [k]: v === '' ? 0 : Number(v) } }));
  const d = useSticky(run.data); // keep the last plan on screen while the next one computes: values glide, nothing blinks

  return (
    <>
      <PageHead eyebrow="Change the business assumptions and see the plan update" title="Campaign planner">
        <SplitToggle value={p.split} onChange={(split) => setP((s) => ({ ...s, split }))} />
        <button className="btn" onClick={() => setP(DEFAULTS)}>Reset to M5 defaults</button>
      </PageHead>
      <PageIntro page="planner" />

      <Tile title="Assumptions">
        <div className="filters" data-tour="pl-costs" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
          {Object.entries(p.costs).map(([k, v]) => (
            <label className="field" key={k}>{k} cost ($)
              <input type="number" inputMode="numeric" enterKeyHint="done" min="0" step="1" value={v} onChange={(e) => setCost(k, e.target.value)} />
            </label>
          ))}
          <label className="field">Budget cap ($)
            <input type="number" inputMode="numeric" enterKeyHint="done" min="0" step="100" placeholder="No cap" value={p.budget} onChange={(e) => setP((s) => ({ ...s, budget: e.target.value }))} />
          </label>
        </div>
        <div className="filters" data-tour="pl-sliders" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: 6 }}>
          <label className="field">Target top {pct(p.topShare, 0)} by uplift
            <input data-field="topShare" type="range" min="0.05" max="0.5" step="0.01" value={p.topShare} onChange={(e) => setP((s) => ({ ...s, topShare: Number(e.target.value) }))} />
            <span className="hint">share treated as Persuadable</span>
          </label>
          <label className="field">Do-not-contact bottom {pct(p.dogShare, 0)}
            <input type="range" min="0" max="0.2" step="0.01" value={p.dogShare} onChange={(e) => setP((s) => ({ ...s, dogShare: Number(e.target.value) }))} />
            <span className="hint">share treated as Sleeping Dogs</span>
          </label>
          <label className="field">High risk ≥ {pct(p.churnHigh, 0)}
            <input type="range" min="0.2" max="0.9" step="0.05" value={p.churnHigh} onChange={(e) => setP((s) => ({ ...s, churnHigh: Number(e.target.value) }))} />
            <span className="hint">splits non-responders into Lost Causes</span>
          </label>
        </div>
      </Tile>

      {run.error && <ErrorBox error={run.error} />}
      {!d && !run.error && <Loading />}
      {d && (
        <div className="bento busy-dim" aria-busy={run.isPending}>
          <Kpi data-tour="pl-kpi" className="dark" label={<Term k="expected-net">Expected net</Term>} num={d.kpis.expectedNet} format={(v) => money(v, { compact: true })} sub={`ROI ${d.kpis.roi}×`} />
          <Kpi data-tour="pl-kpi" className="accent" label="Targeted" num={d.kpis.targeted} format={num} sub={d.cutByBudget ? `${d.cutByBudget} more cut by budget` : 'all eligible funded'} />
          <Kpi data-tour="pl-kpi" label="Spend" num={d.kpis.spend} format={money} sub={p.budget ? `of ${money(Number(p.budget))} budget` : 'no cap'} />
          <Kpi data-tour="pl-kpi" label="Cut-offs" value={<span style={{ fontSize: 26 }}>{signed(d.cutoffs.upliftMin, 3)}</span>} sub={`Persuadable ≥ this · Sleeping Dog ≤ ${signed(d.cutoffs.sleepingDog, 3)}`} />

          <Tile className="span-2" title="Segments under these rules"><SegmentDonut segments={d.segments} /></Tile>
          <Tile data-tour="pl-policies" className="span-2" title="Policy comparison" aside="on simulated true effects">
            <PolicyBars policies={d.policies} />
            <div className="note">Sleeping dogs hit: {d.policies.map((x) => `${x.policy.split(' (')[0]} ${x.sleepingDogsHit}`).join(' · ')}</div>
          </Tile>

          <Tile data-tour="pl-top" className="span-3" title="Who gets funded first" aside="top 15 by expected net">
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>#</th><th>Customer</th><th className="num">Churn</th><th className="num">CLV</th><th className="num">Uplift</th><th>Action</th><th className="num">Cost</th><th className="num">Exp. net</th></tr></thead>
                <tbody>
                  {d.top.map((c, i) => (
                    <tr key={c.customerId}>
                      <td className="mono muted">{i + 1}</td>
                      <td><Link to={`/app/customers/${c.customerId}`}><b>{c.customerId}</b></Link></td>
                      <td className="num">{pct(c.churn_prob, 0)}</td><td className="num">{money(c.clv)}</td><td className="num">{signed(c.uplift)}</td>
                      <td><ActionBadge action={c.action} /></td><td className="num">{money(c.cost)}</td><td className="num"><b>{money(c.exp_net)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Tile>
          <Tile title="Actions">
            <BarList items={['No action', 'Discount', 'Call', 'Loyalty perk', 'Do not contact'].map((a) => [a, d.actions[a] || 0]).map(([a, v]) => ({ label: a, value: v, tone: a === 'No action' ? 'grey' : a === 'Do not contact' ? '' : 'accent' }))} />
          </Tile>
        </div>
      )}
    </>
  );
}
