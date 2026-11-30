// Lightweight, dependency-free charts. All value changes animate via CSS transforms
// (scaleX / scaleY / stroke offsets), so bars glide to new values instead of jumping.
import { useState } from 'react';
import { money, num, signed } from '../utils/format.js';

/**
 * True offer effect per predicted-uplift decile: positive bars grow up (orange), negative hang down (grey).
 * Layout is FIXED (positive area + negative area never change size), only the bars' scale animates,
 * so new data never shifts the page. Hover or focus a column to highlight it with a glow and read its values.
 */
export function DecileChart({ deciles, height = 120, dark = false }) {
  const [active, setActive] = useState(null);
  const negH = Math.round(height * 0.32);
  const maxPos = Math.max(...deciles.map((d) => d.trueEffect), 0.001);
  const maxNeg = Math.max(...deciles.map((d) => -d.trueEffect), 0.001);
  const k = Math.min(height / maxPos, negH / maxNeg); // one px-per-unit scale for both directions
  const a = active != null ? deciles[active] : null;

  return (
    <figure className={`decile${active != null ? ' has-active' : ''}`} style={{ margin: 0, color: dark ? '#fafafa' : 'var(--ink)' }}
      onMouseLeave={() => setActive(null)}>
      <div className="decile-cols" role="group" aria-label="True effect of an offer by predicted uplift decile">
        {deciles.map((d, i) => {
          const pos = Math.max(0, d.trueEffect) * k / height;
          const neg = Math.max(0, -d.trueEffect) * k / negH;
          return (
            <button type="button" key={d.decile} className={`decile-col${active === i ? ' active' : ''}`}
              onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              aria-label={`Decile ${d.decile}: true effect ${signed(d.trueEffect, 3)}, predicted uplift ${signed(d.predictedUplift, 3)}`}>
              <span className="decile-pos-area" style={{ height }}><span className="bar-pos" style={{ transform: `scaleY(${pos})` }} /></span>
              <span className="decile-zero" />
              <span className="decile-neg-area" style={{ height: negH }}><span className="bar-neg" style={{ transform: `scaleY(${neg})` }} /></span>
              <span className="decile-label">{d.decile}</span>
            </button>
          );
        })}
      </div>
      <figcaption className="decile-readout" aria-live="polite">
        {a ? (
          <>
            <b>Decile {a.decile}</b>
            <span>true effect <b className="tnum">{signed(a.trueEffect, 3)}</b></span>
            <span>predicted <b className="tnum">{signed(a.predictedUplift, 3)}</b></span>
            <span>{a.trueEffect >= 0 ? 'offer helps' : 'offer backfires'}</span>
          </>
        ) : <span className="readout-hint">Hover a bar to see its decile</span>}
      </figcaption>
    </figure>
  );
}

const SEGS = [
  ['Persuadable', 'var(--accent)'],
  ['Sure Thing', 'var(--grey-1)'],
  ['Sleeping Dog', 'var(--ink)'],
  ['Lost Cause', 'var(--grey-2)'],
];

/** Donut built from SVG stroke segments: each arc sweeps smoothly to its new length when data changes. */
export function SegmentDonut({ segments, center = 'customers' }) {
  const [active, setActive] = useState(null);
  const total = SEGS.reduce((s, [k]) => s + (segments[k] || 0), 0) || 1;
  const R = 52;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const arcs = SEGS.map(([k, color]) => {
    const len = ((segments[k] || 0) / total) * C;
    const arc = { k, color, len, offset: -acc };
    acc += len;
    return arc;
  });
  const shown = active ?? null;

  return (
    <div className={`donut-wrap${shown ? ' has-active' : ''}`} onMouseLeave={() => setActive(null)}>
      <svg className="donut-svg" viewBox="0 0 132 132" role="img" aria-label={SEGS.map(([k]) => `${k} ${segments[k] || 0}`).join(', ')}>
        <circle cx="66" cy="66" r="64" className="donut-ring" />
        <g transform="rotate(-90 66 66)">
          {arcs.map((a) => (
            <circle key={a.k} cx="66" cy="66" r={R} className={`donut-arc${shown === a.k ? ' active' : ''}`}
              stroke={a.color} strokeDasharray={`${a.len} ${C}`} strokeDashoffset={a.offset}
              onMouseEnter={() => setActive(a.k)} />
          ))}
        </g>
        <circle cx="66" cy="66" r="38" className="donut-hole-svg" />
      </svg>
      <div className="donut-center" aria-hidden="true">
        <b className="tnum">{num(shown ? segments[shown] || 0 : total)}</b>
        <span className="note">{shown ? shown : center}</span>
      </div>
      <div className="donut-list">
        {SEGS.map(([k, color]) => (
          <button type="button" key={k} className={`donut-item${shown === k ? ' active' : ''}`}
            onMouseEnter={() => setActive(k)} onFocus={() => setActive(k)} onBlur={() => setActive(null)}>
            <span className="sw" style={{ background: color }} aria-hidden="true" />{k}<b className="tnum">{num(segments[k] || 0)}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bars with labels on top. Fill animates with scaleX. items: [{label, value, display?, tone?}] */
export function BarList({ items, max }) {
  const m = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="barlist">
      {items.map((it) => (
        <div className="barlist-row" key={it.label}>
          <div className="barlist-top"><span style={{ fontWeight: it.bold ? 700 : 500 }}>{it.label}</span><b className="mono tnum">{it.display ?? num(it.value)}</b></div>
          <div className="barlist-track" aria-hidden="true">
            <div className={`barlist-fill ${it.tone || ''}`} style={{ transform: `scaleX(${Math.max(0, Math.min(1, it.value / m))})` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PolicyBars({ policies }) {
  return (
    <BarList items={policies.map((p) => ({
      label: `${p.policy.split(' (')[0]} · ${num(p.customers)} people · ${money(p.spend)} spend`, // short label: never wraps, so the tile height stays fixed
      value: p.net, display: money(p.net, { compact: true }),
      tone: p.policy.startsWith('RetainIQ') ? 'accent' : p.policy.startsWith('Blanket') ? 'grey' : '',
      bold: p.policy.startsWith('RetainIQ'),
    }))} />
  );
}

/** SHAP reasons as diverging bars around a centre line; each half-bar scales from the centre. */
export function ReasonBars({ reasons }) {
  if (!reasons?.length) return null;
  const max = Math.max(...reasons.map((r) => Math.abs(r.shap)), 0.01);
  return (
    <div className="reasons">
      {reasons.map((r) => (
        <div className="reason" key={r.feature}>
          <span><b>{r.feature.replace(/_/g, ' ')}</b> = {String(r.value)}</span>
          <div className="reason-track" aria-hidden="true">
            <div className="reason-mid" />
            <div className="reason-fill raises" style={{ transform: `scaleX(${r.direction === 'raises' ? Math.abs(r.shap) / max : 0})` }} />
            <div className="reason-fill lowers" style={{ transform: `scaleX(${r.direction === 'lowers' ? Math.abs(r.shap) / max : 0})` }} />
          </div>
          <span className={r.direction === 'raises' ? 'delta-up' : 'delta-down'} style={{ whiteSpace: 'nowrap' }}>
            {r.direction === 'raises' ? '↑ raises risk' : '↓ lowers risk'}
          </span>
        </div>
      ))}
    </div>
  );
}
