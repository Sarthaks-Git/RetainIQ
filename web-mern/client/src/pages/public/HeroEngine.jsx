// The landing-page illustration: customers stream out of the database, get a churn risk at the first gate,
// an offer effect (uplift) at the second, and drop into one of the four segments. Only Persuadables get an offer,
// so the "value kept" counter only moves for them. Proportions are exaggerated slightly so every segment shows up.
// Pauses when off screen or in a background tab; a still frame for prefers-reduced-motion.
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../components/motion.jsx';

const SEGS = [
  { key: 'Persuadable', y: 58, fill: '#ff6a1f', text: '#111', action: 'Send an offer', w: 0.26, risk: [0.55, 0.8], up: [0.08, 0.2] },
  { key: 'Sure Thing', y: 146, fill: '#ffffff', text: '#111', action: 'Leave alone: they stay', w: 0.46, risk: [0.04, 0.2], up: [-0.02, 0.03] },
  { key: 'Lost Cause', y: 234, fill: '#d4d4d8', text: '#111', action: 'Don’t spend: they leave', w: 0.14, risk: [0.8, 0.95], up: [-0.01, 0.02] },
  { key: 'Sleeping Dog', y: 322, fill: '#111111', text: '#fff', action: 'Never contact', w: 0.14, risk: [0.1, 0.3], up: [-0.2, -0.08] },
];
const TRACK_Y = 190, X0 = 112, XA = 372, BUCKET_X = 432;
const GATE1 = 186, GATE2 = 296;
const LEN_A = XA - X0, LEN_B = 92, SPEED = 125, SPAWN_MS = 430;

const rand = ([a, b]) => a + Math.random() * (b - a);
function pickSeg() {
  let r = Math.random();
  for (let i = 0; i < SEGS.length; i++) { r -= SEGS[i].w; if (r <= 0) return i; }
  return 1;
}
const bez = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

/** Where a dot is after travelling s pixels, and how far along it is. */
function place(s, seg) {
  if (s <= LEN_A) return { x: X0 + s, y: TRACK_Y };
  const t = Math.min(1, (s - LEN_A) / LEN_B);
  const y = SEGS[seg].y;
  return { x: bez(t, XA, XA + 40, BUCKET_X - 30, BUCKET_X), y: bez(t, TRACK_Y, TRACK_Y, y, y) };
}

const STILL = {
  dots: [[60, 0], [150, 1], [215, 2], [300, 3], [330, 0], [370, 1]].map(([s, seg], i) => ({ id: i, s, seg, ...gen(seg) })),
  counts: [52, 98, 29, 30], kept: 18_640, gate1: '72%', gate2: '+0.14',
};
function gen(seg) { const g = SEGS[seg]; return { risk: rand(g.risk), up: rand(g.up) }; }

export default function HeroEngine() {
  const reduce = prefersReducedMotion();
  const [state, setState] = useState(() => (reduce ? STILL : { dots: [], counts: [0, 0, 0, 0], kept: 0, gate1: '–', gate2: '–' }));
  const wrap = useRef(null);
  const sim = useRef({ ...state, nextId: 1, sinceSpawn: SPAWN_MS });

  useEffect(() => {
    if (reduce) return undefined;
    let raf; let last = 0; let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
    if (wrap.current) io.observe(wrap.current);

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (!visible || document.hidden) return;
      const S = sim.current;
      S.sinceSpawn += dt;
      if (S.sinceSpawn >= SPAWN_MS) {
        S.sinceSpawn = 0;
        const seg = pickSeg();
        S.dots = [...S.dots, { id: S.nextId++, s: 0, seg, ...gen(seg) }];
      }
      const counts = [...S.counts];
      let { kept, gate1, gate2 } = S;
      S.dots = S.dots.filter((d) => {
        const before = d.s;
        d.s += (SPEED * dt) / 1000;
        if (before < GATE1 - X0 && d.s >= GATE1 - X0) gate1 = `${Math.round(d.risk * 100)}%`;
        if (before < GATE2 - X0 && d.s >= GATE2 - X0) gate2 = Math.abs(d.up) < 0.005 ? '0.00' : `${d.up > 0 ? '+' : '−'}${Math.abs(d.up).toFixed(2)}`;
        if (d.s >= LEN_A + LEN_B) {
          counts[d.seg] += 1;
          if (d.seg === 0) kept += Math.round(260 + Math.random() * 260);
          return false;
        }
        return true;
      });
      S.counts = counts; S.kept = kept; S.gate1 = gate1; S.gate2 = gate2;
      setState({ dots: S.dots.map((d) => ({ ...d })), counts, kept, gate1, gate2 });
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [reduce]);

  const { dots, counts, kept, gate1, gate2 } = state;
  return (
    <figure className="engine" ref={wrap}>
      <svg viewBox="0 0 600 380" role="img" aria-labelledby="engine-title engine-desc">
        <title id="engine-title">How RetainIQ sorts customers</title>
        <desc id="engine-desc">Customers flow from the database through two checks, churn risk and offer effect, and are sorted into four segments: Persuadable gets an offer, Sure Thing and Lost Cause get nothing, Sleeping Dog is never contacted.</desc>

        {/* source */}
        <g>
          <rect x="2" y="132" width="102" height="116" rx="12" className="eng-box" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x="16" y={150 + i * 16} width={i === 3 ? 44 : 74} height="7" rx="3.5" className="eng-line" />)}
          <text x="53" y="232" className="eng-small" textAnchor="middle">customers</text>
        </g>

        {/* track and gates */}
        <line x1={X0 - 6} y1={TRACK_Y} x2={XA} y2={TRACK_Y} className="eng-track" />
        {[[GATE1, 'Churn risk', gate1], [GATE2, 'Offer effect', gate2]].map(([x, label, val], i) => (
          <g key={label}>
            <text x={x} y={TRACK_Y - 58} className="eng-label" textAnchor="middle">{i + 1}. {label}</text>
            <rect x={x - 5} y={TRACK_Y - 44} width="10" height="30" rx="3" className="eng-post" />
            <rect x={x - 5} y={TRACK_Y + 14} width="10" height="30" rx="3" className="eng-post" />
            <text x={x} y={TRACK_Y + 70} className="eng-val" textAnchor="middle">{val}</text>
          </g>
        ))}

        {/* buckets */}
        {SEGS.map((g, i) => (
          <g key={g.key} className={i === 0 ? 'eng-bucket eng-bucket-hot' : 'eng-bucket'}>
            <rect x={BUCKET_X} y={g.y - 34} width="166" height="68" rx="12" fill={g.fill} className="eng-box" />
            <text x={BUCKET_X + 14} y={g.y - 9} className="eng-seg" fill={g.text}>{g.key}</text>
            <text x={BUCKET_X + 14} y={g.y + 16} className="eng-small" style={{ fill: g.text }}>{g.action}</text>
            <text x={BUCKET_X + 152} y={g.y - 9} className="eng-count" fill={g.text} textAnchor="end">{counts[i]}</text>
          </g>
        ))}

        {/* customers */}
        {dots.map((d) => {
          const { x, y } = place(d.s, d.seg);
          const scored = d.s >= GATE1 - X0;
          const sorted = d.s >= GATE2 - X0;
          const g = SEGS[d.seg];
          const fade = d.s > LEN_A + LEN_B - 14 ? Math.max(0, (LEN_A + LEN_B - d.s) / 14) : 1;
          return (
            <g key={d.id} transform={`translate(${x} ${y})`} opacity={fade}>
              {scored && <circle r={9 + d.risk * 7} className="eng-risk" style={{ opacity: 0.18 + d.risk * 0.5 }} />}
              <circle r="8" fill={sorted ? g.fill : '#fff'} className="eng-dot" />
            </g>
          );
        })}
      </svg>
      <figcaption className="engine-ticker" aria-live="off">
        <span><b className="tnum">{counts[0]}</b> offers sent</span>
        <span><b className="tnum">${kept.toLocaleString()}</b> customer value kept</span>
        <span><b className="tnum">{counts[3]}</b> Sleeping Dogs left alone</span>
      </figcaption>
    </figure>
  );
}
