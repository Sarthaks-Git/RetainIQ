import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroEngine from './HeroEngine.jsx';

// Real results on the 1,409 held-out test customers (from the dashboard's policy comparison).
const POLICIES = [
  { name: 'Discount for everyone', note: '$15 to all 1,409 customers', spend: 21135, net: 451059, dogs: 69 },
  { name: 'Discount for the riskiest', note: '$15 to the 282 highest-risk', spend: 4230, net: 467381, dogs: 1 },
  { name: 'RetainIQ targeting', note: 'best offer for 282 Persuadables', spend: 3760, net: 471146, dogs: 0, ours: true },
];
const MAX_SPEND = 21135, MAX_DOGS = 69;

const SEGMENT_ROWS = [
  ['Persuadable', 'Leaves', 'Stays', 'Sends the best-value offer', 'Persuadable'],
  ['Sure Thing', 'Stays', 'Stays', 'Spends nothing: they were staying anyway', 'Sure-Thing'],
  ['Lost Cause', 'Leaves', 'Leaves', 'Spends nothing: no offer changes their mind', 'Lost-Cause'],
  ['Sleeping Dog', 'Stays', 'Leaves', 'Marks “Do not contact”', 'Sleeping-Dog'],
];

const STEPS = [
  { title: 'Score every customer', body: 'A churn model gives each customer a risk of leaving, and a value model estimates what they are worth over their lifetime.', page: 'Dashboard', to: '/app' },
  { title: 'Estimate what an offer would change', body: 'An uplift model predicts how much a discount, call or loyalty perk changes each customer’s chance of staying, including when it makes things worse.', page: 'Score / what-if', to: '/app/what-if' },
  { title: 'Sort and rank', body: 'Risk and uplift put each customer in one of four segments, and the ones worth contacting are ranked by value kept minus offer cost.', page: 'Customers', to: '/app/customers' },
  { title: 'Plan the campaign', body: 'Enter your real offer costs and budget. The plan, its return and its comparison with a blanket discount update as you type.', page: 'Campaign planner', to: '/app/planner' },
];

const money = (v) => `$${Math.round(v).toLocaleString()}`;

/** Adds .in once the element scrolls into view (used once, for the comparison bars). */
function useSeen() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.35 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}

export default function Landing() {
  const [cmpRef, cmpSeen] = useSeen();

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Spend retention money only where it changes the outcome.</h1>
          <p className="hero-lede">
            RetainIQ predicts which customers are about to leave, which of them an offer would really keep,
            and which would leave <em>because</em> you contacted them. Then it tells your team who to contact first.
          </p>
          <div className="hero-ctas">
            <Link className="btn primary big" to="/app">Open the live demo</Link>
            <Link className="btn big" to="/learn">How it works, in plain words</Link>
          </div>
        </div>
        <HeroEngine />
      </section>

      <section className="pub-section" id="segments">
        <div className="sec-head">
          <h2>Four kinds of at-risk customer. Only one is worth paying for.</h2>
          <p>A high churn risk doesn’t mean an offer will work. What matters is how each customer reacts to being contacted.</p>
        </div>
        <div className="table-wrap">
          <table className="seg-table">
            <thead><tr><th scope="col">Customer</th><th scope="col">If you do nothing</th><th scope="col">If you send an offer</th><th scope="col">What RetainIQ does</th></tr></thead>
            <tbody>
              {SEGMENT_ROWS.map(([name, without, withOffer, action, cls]) => (
                <tr key={name} className={`seg-row ${cls}`}>
                  <th scope="row"><span className={`badge ${cls}`}>{name}</span></th>
                  <td className={without === 'Leaves' ? 'leaves' : 'stays'}>{without}</td>
                  <td className={withOffer === 'Leaves' ? 'leaves' : 'stays'}>{withOffer}</td>
                  <td>{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pub-section" id="results">
        <div className="sec-head">
          <h2>Same customers, three ways to spend the budget.</h2>
          <p>Measured on 1,409 customers the models never saw during training. The offer effects in this dataset are simulated, which is what lets us score each approach against what really would have happened.</p>
        </div>
        <div className={`cmp${cmpSeen ? ' in' : ''}`} ref={cmpRef}>
          <div className="cmp-head" aria-hidden="true"><span /><span>Spent on offers</span><span>Loyal customers pushed away</span><span>Value kept, after costs</span></div>
          {POLICIES.map((p) => (
            <div key={p.name} className={`cmp-row${p.ours ? ' ours' : ''}`}>
              <div className="cmp-name"><b>{p.name}</b><span>{p.note}</span></div>
              <div className="cmp-cell"><span className="cmp-label">Spent on offers</span>
                <span className="cmp-bar"><i style={{ '--w': p.spend / MAX_SPEND }} /></span><b className="tnum">{money(p.spend)}</b></div>
              <div className="cmp-cell"><span className="cmp-label">Loyal customers pushed away</span>
                <span className="cmp-bar dogs"><i style={{ '--w': p.dogs / MAX_DOGS }} /></span><b className="tnum">{p.dogs}</b></div>
              <div className="cmp-cell"><span className="cmp-label">Value kept, after costs</span><b className="tnum cmp-net">{money(p.net)}</b></div>
            </div>
          ))}
        </div>
        <p className="cmp-sum">RetainIQ keeps the most value while spending 82% less than a blanket discount, and it doesn’t contact a single Sleeping Dog.</p>
      </section>

      <section className="pub-section" id="how">
        <div className="sec-head">
          <h2>How it works</h2>
          <p>Four steps, each with its own page in the app. Every page has a guided tour, so nobody needs a data science background.</p>
        </div>
        <ol className="how">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="how-n" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              <Link to={s.to}>Open {s.page}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="demo-band" id="demo">
        <div>
          <h2>See it on real data.</h2>
          <p>The demo runs on 7,043 telecom customers. Every page has a guided tour, so you can start anywhere.</p>
        </div>
        <div className="demo-links">
          <Link className="demo-link primary" to="/app"><b>Dashboard</b><span>The one-screen summary and who to contact first</span></Link>
          <Link className="demo-link" to="/app/customers"><b>Customers</b><span>The ranked action list, with the reason behind each risk</span></Link>
          <Link className="demo-link" to="/app/planner"><b>Campaign planner</b><span>Your costs and budget in, the whole plan out</span></Link>
        </div>
      </section>
    </>
  );
}
