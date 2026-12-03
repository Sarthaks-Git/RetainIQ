import { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useCustomer, useScore, useModels } from '../api/hooks.js';
import { PageHead, Tile, SegmentBadge, ActionBadge, ErrorBox, Loading } from '../components/ui.jsx';
import { ReasonBars } from '../components/charts.jsx';
import { money, pct, signed, label } from '../utils/format.js';
import { useSticky, AnimatedNumber } from '../components/motion.jsx';
import { Select } from '../components/Select.jsx';
import { PageIntro } from '../learn/PageIntro.jsx';
import { Term } from '../learn/Term.jsx';

// A typical new month-to-month fibre customer: a sensible starting point when no customer is chosen.
const DEFAULT = {
  gender: 'Female', senior_citizen: 'No', partner: 'No', dependents: 'No', tenure_months: 4, phone_service: 'Yes',
  multiple_lines: 'No', internet_service: 'Fiber optic', online_security: 'No', online_backup: 'No', device_protection: 'No',
  tech_support: 'No', streaming_tv: 'Yes', streaming_movies: 'No', contract: 'Month-to-month', paperless_billing: 'Yes',
  payment_method: 'Electronic check', monthly_charges: 85, total_charges: 340,
};
const NUMERIC = { tenure_months: [0, 72, 1], monthly_charges: [18, 120, 0.5], total_charges: [0, 9000, 1] };

export default function WhatIf() {
  const [sp] = useSearchParams();
  const fromId = sp.get('from');
  const base = useCustomer(fromId);
  const meta = useModels();
  const score = useScore();
  const [form, setForm] = useState(null);
  const timer = useRef();

  // Initialise the form from the chosen customer (or defaults) once data is available.
  useEffect(() => {
    if (fromId && base.data) setForm({ ...base.data.features });
    else if (!fromId) setForm({ ...DEFAULT });
  }, [fromId, base.data]);

  // Re-score automatically 350 ms after the last change (debounced, so typing doesn't flood the API).
  useEffect(() => {
    if (!form || Object.values(form).some((v) => v === '')) return; // wait until every field has a value
    clearTimeout(timer.current);
    timer.current = setTimeout(() => score.mutate(form), 350);
    return () => clearTimeout(timer.current);
  }, [form]); // eslint-disable-line

  // Hooks must run on every render, so this sits above the early returns below.
  const last = useSticky(score.data); // previous result stays visible while re-scoring, then animates to the new one

  if (fromId && base.isLoading) return <Loading />;
  if (fromId && base.error) return <ErrorBox error={base.error} />;
  if (!form) return <Loading />;

  const cats = meta.data?.meta?.categories;
  const r = last?.result;
  const b = base.data?.score;
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <PageHead eyebrow={fromId ? `Starting from customer ${fromId}` : 'Starting from a typical new customer'} title="Score / what-if">
        {fromId && <Link className="btn" to={`/app/customers/${fromId}`}>← Back to customer</Link>}
        <button className="btn" onClick={() => setForm(fromId ? { ...base.data.features } : { ...DEFAULT })}>Reset inputs</button>
      </PageHead>
      <PageIntro page="whatif" />

      {/* Phones: the result would sit below 19 inputs, so a compact live summary stays pinned at the top. */}
      {r && (
        <div className="wi-sticky busy-dim" aria-busy={score.isPending} aria-live="polite">
          <span className="kpi-label">Churn</span>
          <b className="tnum"><AnimatedNumber value={r.churn_prob} format={(x) => pct(x, 0)} /></b>
          {b && Math.abs(r.churn_prob - b.churn_prob) > 0.005 && (
            <span className={r.churn_prob > b.churn_prob ? 'delta-up' : 'delta-down'}>
              {r.churn_prob > b.churn_prob ? '+' : ''}{((r.churn_prob - b.churn_prob) * 100).toFixed(0)} pts
            </span>
          )}
          <span className="wi-sticky-right"><SegmentBadge segment={r.segment} /></span>
        </div>
      )}

      <div className="bento">
        <Tile data-tour="wi-inputs" className="span-2 row-2" title="Customer inputs" aside="change anything: the score updates live">
          <form className="filters wi-form" onSubmit={(e) => e.preventDefault()}>
            {Object.keys(DEFAULT).map((k) => NUMERIC[k] ? (
              <label className="field" key={k}>{label(k)}
                <input data-field={k} type="number" inputMode={NUMERIC[k][2] === 1 ? 'numeric' : 'decimal'} enterKeyHint="done" min={NUMERIC[k][0]} max={NUMERIC[k][1]} step={NUMERIC[k][2]} value={form[k]}
                  onChange={(e) => update(k, e.target.value === '' ? '' : Number(e.target.value))} />
              </label>
            ) : (
              <label className="field" key={k}>{label(k)}
                <Select data-field={k} value={form[k]} onChange={(v) => update(k, v)} options={cats?.[k] ?? [form[k]]} />
              </label>
            ))}
          </form>
        </Tile>

        <Tile data-tour="wi-pred" className="dark span-2 busy-dim" aria-busy={score.isPending && !!r} title="Prediction" aside={score.isPending ? 'scoring…' : last ? `${last.ms} ms` : ''}>
          {score.error && <ErrorBox error={score.error} />}
          {r && (
            <div className="stat-grid" style={{ color: 'var(--ink)' }}>
              <Stat name={<Term k="churn-risk">Churn risk</Term>} n={r.churn_prob} f={(x) => pct(x, 0)} base={b && pct(b.churn_prob, 0)} delta={b && r.churn_prob - b.churn_prob} />
              <Stat name="Lifetime value" n={r.clv} f={money} base={b && money(b.clv)} />
              <Stat name={<Term k="uplift">Uplift</Term>} n={r.uplift} f={(x) => signed(x)} base={b && signed(b.uplift)} />
            </div>
          )}
          {r && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <SegmentBadge segment={r.segment} /><ActionBadge action={r.action} />
              <span className="muted">{r.segment_meaning}{r.exp_net ? ` · expected net ${money(r.exp_net)}` : ''}</span>
            </div>
          )}
        </Tile>

        <Tile data-tour="wi-why" className="span-2" title="Why" aside={<><Term k="shap">SHAP</Term> drivers for these inputs</>}>
          {r ? <ReasonBars reasons={r.reasons} /> : <span className="note">Waiting for the first score…</span>}
        </Tile>
      </div>
    </>
  );
}

function Stat({ name, n, f, base, delta }) {
  return (
    <div className="stat" style={{ background: '#fff' }}>
      <span>{name}</span><b><AnimatedNumber value={n} format={f} /></b>
      {base && <span className="note">was {base}{delta != null && Math.abs(delta) > 0.005 &&
        <em className={delta > 0 ? 'delta-up' : 'delta-down'} style={{ fontStyle: 'normal' }}> ({delta > 0 ? '+' : ''}{(delta * 100).toFixed(0)} pts)</em>}</span>}
    </div>
  );
}
