import { Link } from 'react-router-dom';
import { GLOSSARY, LEARN_ORDER } from '../../learn/glossary.js';

/** Chance of staying without and with an offer, for the uplift explanation. */
function UpliftPicture() {
  const rows = [
    ['Persuadable', 40, 62], ['Sure Thing', 92, 93], ['Sleeping Dog', 85, 66],
  ];
  return (
    <figure className="learn-fig">
      <div className="up-legend"><span><i className="no-offer" />No offer</span><span><i className="offer" />With offer</span></div>
      {rows.map(([name, a, b]) => (
        <div key={name} className="up-row">
          <span className="up-name">{name}</span>
          <div className="up-bars">
            <span className="up-bar no-offer" style={{ width: `${a}%` }}>{a}%</span>
            <span className="up-bar offer" style={{ width: `${b}%` }}>{b}%</span>
          </div>
          <b className={`up-delta ${b - a > 2 ? 'pos' : b - a < -2 ? 'neg' : ''}`}>{b - a > 0 ? '+' : ''}{b - a} pts</b>
        </div>
      ))}
      <figcaption>Chance of staying. Uplift is the difference: big for Persuadables, roughly zero for Sure Things, negative for Sleeping Dogs.</figcaption>
    </figure>
  );
}

function SegmentsPicture() {
  return (
    <figure className="learn-fig quad">
      <div className="quad-grid">
        <span className="quad-axis y">Does an offer help?</span>
        <div className="quad-cell Persuadable"><b>Persuadable</b><span>High risk, offer helps. Contact.</span></div>
        <div className="quad-cell Sure-Thing"><b>Sure Thing</b><span>Low risk, offer doesn’t matter. Leave alone.</span></div>
        <div className="quad-cell Lost-Cause"><b>Lost Cause</b><span>High risk, offer doesn’t help. Don’t spend.</span></div>
        <div className="quad-cell Sleeping-Dog"><b>Sleeping Dog</b><span>Offer backfires. Never contact.</span></div>
      </div>
    </figure>
  );
}

const PICTURES = { uplift: UpliftPicture, segments: SegmentsPicture };
const SEGMENT_KEYS = ['persuadable', 'sure-thing', 'lost-cause', 'sleeping-dog'];

const PAGES = [
  ['Dashboard', 'The one-screen summary: how much a targeted campaign is worth and who to contact first.'],
  ['Customers', 'The ranked action list. Filter by segment, action or risk and open any customer.'],
  ['Customer detail', 'One customer’s predictions, the recommended action and the reasons behind it.'],
  ['Score / what-if', 'Change a customer’s details and see the prediction change instantly.'],
  ['Campaign planner', 'Enter offer costs and a budget; the whole plan recalculates.'],
  ['Models', 'How accurate the predictions are, measured on customers the models never saw.'],
];

export default function Learn() {
  return (
    <div className="learn">
      <aside className="learn-toc" aria-label="On this page">
        <b>On this page</b>
        <a href="#start">The idea in one minute</a>
        {LEARN_ORDER.map((k) => <a key={k} href={`#${k}`}>{GLOSSARY[k].term}</a>)}
        <a href="#pages">Which page to use</a>
      </aside>

      <article className="learn-body">
        <header id="start" className="learn-intro">
          <h1>How RetainIQ works</h1>
          <p className="learn-lede">Every subscription business loses customers. Retention offers like discounts, calls and perks can keep some of them, but they cost money, most go to people who were staying anyway, and some push loyal customers away.</p>
          <p>RetainIQ answers three questions for every customer: <b>how likely are they to leave</b>, <b>how much are they worth</b>, and <b>would an offer actually change their mind</b>. Only customers where the answer to the last question is “yes” get an offer, starting with the ones where it keeps the most value.</p>
          <p>The ideas below are everything you need to read the app. Underlined words inside the app link back here.</p>
        </header>

        {LEARN_ORDER.map((k) => {
          const g = GLOSSARY[k];
          const Pic = PICTURES[k];
          return (
            <section key={k} id={k} className="learn-sec">
              <h2>{g.term}</h2>
              <p className="learn-short">{g.short}</p>
              <p>{g.long}</p>
              {Pic && <Pic />}
              {k === 'segments' && (
                <dl className="learn-segs">
                  {SEGMENT_KEYS.map((s) => (
                    <div key={s} id={s}><dt><span className={`badge ${GLOSSARY[s].term.replace(' ', '-')}`}>{GLOSSARY[s].term}</span></dt>
                      <dd>{GLOSSARY[s].long} <span className="muted">Example: {GLOSSARY[s].example}</span></dd></div>
                  ))}
                </dl>
              )}
              {g.example && k !== 'segments' && <p className="learn-ex"><b>Example</b>{g.example}</p>}
            </section>
          );
        })}

        <section id="pages" className="learn-sec">
          <h2>Which page to use</h2>
          <table className="data learn-table">
            <thead><tr><th>Page</th><th>Use it to</th></tr></thead>
            <tbody>{PAGES.map(([p, use]) => (
              <tr key={p}><td><b>{p}</b></td><td>{use}</td></tr>
            ))}</tbody>
          </table>
          <p className="note">Every page also has a “Page guide” button that walks you through it, and an “About this page” panel at the top.</p>
          <div className="learn-cta">
            <Link className="btn primary big" to="/app">Open the app</Link>
          </div>
        </section>
      </article>
    </div>
  );
}
