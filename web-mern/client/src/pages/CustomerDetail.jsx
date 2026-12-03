import { useParams, Link } from 'react-router-dom';
import { useCustomer } from '../api/hooks.js';
import { PageHead, Tile, Kpi, SegmentBadge, ActionBadge, Loading, ErrorBox } from '../components/ui.jsx';
import { ReasonBars } from '../components/charts.jsx';
import { money, pct, signed, label } from '../utils/format.js';
import { PageIntro } from '../learn/PageIntro.jsx';
import { Term } from '../learn/Term.jsx';

const MEANING = {
  Persuadable: 'Likely to respond to an offer',
  'Sure Thing': 'Likely to stay without an offer',
  'Lost Cause': 'Unlikely to be saved by an offer',
  'Sleeping Dog': 'An offer may push them to leave',
};

export default function CustomerDetail() {
  const { id } = useParams();
  const { data: c, isLoading, error, refetch } = useCustomer(id);
  if (isLoading) return <Loading />;
  if (error) return <><PageHead eyebrow="Customer" title={id} /><ErrorBox error={error} retry={error.status === 404 ? null : refetch} /></>;

  const { score: s, decision: d, features: f } = c;
  const targeted = d.exp_net > 0;
  return (
    <>
      <PageHead eyebrow={`Customer · ${c.split} set`} title={c.customerId}>
        <SegmentBadge segment={d.segment} />
        <Link className="btn" to="/app/customers">← All customers</Link>
        <Link data-tour="cust-whatif" className="btn primary" to={`/app/what-if?from=${c.customerId}`}>Open in what-if</Link>
      </PageHead>
      <PageIntro page="customer" />

      <p className="muted" style={{ margin: 0 }}>
        {f.tenure_months} {f.tenure_months === 1 ? 'month' : 'months'} · {f.contract} · {f.internet_service} internet · {money(f.monthly_charges)}/month · pays by {f.payment_method.toLowerCase()}
      </p>

      <div className="bento">
        <Kpi data-tour="cust-kpi" label={<Term k="churn-risk">Churn risk</Term>} value={<span className={`risk-${s.risk_level}`}>{pct(s.churn_prob, 0)}</span>} sub={`${s.risk_level} risk`} />
        <Kpi data-tour="cust-kpi" label={<Term k="clv">Lifetime value</Term>} value={money(s.clv)} sub="estimated CLV" />
        <Kpi data-tour="cust-kpi" label={<Term k="uplift">Offer uplift</Term>} value={signed(s.uplift)} sub={MEANING[d.segment]} />
        <Tile className={targeted ? 'accent' : d.action === 'Do not contact' ? 'dark' : ''} title="Recommended action" data-tour="cust-action">
          <span className="kpi-value" style={{ fontSize: 32 }}>{d.action}</span>
          <span className="kpi-sub">
            {targeted ? `Cost ${money(d.cost)} · expected net ${money(d.exp_net)} · ROI ${Math.round(d.roi)}×`
              : d.action === 'Do not contact' ? 'Contacting them could make them leave.' : 'No retention spend recommended.'}
          </span>
        </Tile>

        <Tile data-tour="cust-why" className="span-2" title="Why this customer is at risk" aside={<>top <Term k="shap">SHAP</Term> drivers</>}>
          <ReasonBars reasons={c.reasons} />
          <p className="note" style={{ margin: 0 }}>Each bar is that feature’s push on the churn prediction (log-odds), grouped back to the original feature.</p>
        </Tile>

        <Tile className="span-2" title="Profile">
          <div className="stat-grid">
            {Object.entries(f).map(([k, v]) => (
              <div className="stat" key={k} style={{ padding: '8px 10px' }}><span>{label(k)}</span><b style={{ fontSize: 15 }}>{String(v)}</b></div>
            ))}
          </div>
        </Tile>

        <Tile data-tour="cust-truth" className="span-4" title="Check against the hidden truth" aside="simulated data · for evaluation only">
          <div className="stat-grid">
            <div className="stat"><span>Actually churned</span><b>{c.actual.churned ? 'Yes' : 'No'}</b></div>
            <div className="stat"><span>Dataset CLV</span><b>{money(c.actual.clv)}</b></div>
            <div className="stat"><span>True segment</span><b>{c.truth.segment}</b></div>
            <div className="stat"><span>True offer effect</span><b>{c.truth.effect > 0 ? 'Saved (+1)' : c.truth.effect < 0 ? 'Harmed (−1)' : 'None (0)'}</b></div>
            <div className="stat"><span>Prediction</span><b><ActionBadge action={d.action} /></b></div>
          </div>
        </Tile>
      </div>
    </>
  );
}
