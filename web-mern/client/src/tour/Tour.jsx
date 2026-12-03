// Guided page tour: dims the page, spotlights one section at a time and explains it.
// Dependency-free. Keyboard: → / Enter next, ← back, Esc close.
// Each page's guide starts by itself the first time this browser opens that page.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TOURS, tourKeyFor } from './steps.js';

const TourCtx = createContext({ start: () => {}, available: false });
export const useTour = () => useContext(TourCtx);

const SEEN = 'retainiq.tour.seen.';           // localStorage key prefix: guides this browser has finished
const AUTO_KEY = 'retainiq.tour.auto';        // 'off' = never open guides by themselves
const PAD = 8;                                // spotlight padding around the target
const CARD_W = 400;

const autoGuidesOn = () => localStorage.getItem(AUTO_KEY) !== 'off';

export function TourProvider({ children }) {
  const { pathname } = useLocation();
  const key = tourKeyFor(pathname);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  const start = useCallback(() => { if (key) { setIndex(0); setOpen(true); } }, [key]);
  const close = () => { setOpen(false); if (key) localStorage.setItem(SEEN + key, '1'); };

  // Close if the user navigates away mid-tour.
  useEffect(() => { setOpen(false); }, [pathname]);

  // First visit to a page: start its guide once the page has rendered the section it points at first.
  useEffect(() => {
    if (!key || localStorage.getItem(SEEN + key) || !autoGuidesOn()) return undefined;
    const firstTarget = TOURS[key].steps.find((s) => s.target)?.target;
    let tries = 0;
    let later;
    const t = setInterval(() => {
      tries += 1;
      if (!firstTarget || document.querySelector(firstTarget)) { clearInterval(t); later = setTimeout(start, 600); }
      else if (tries > 40) clearInterval(t); // the page never finished loading: don't pop up late
    }, 250);
    return () => { clearInterval(t); clearTimeout(later); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <TourCtx.Provider value={{ start, available: !!key }}>
      {children}
      {open && key && <TourOverlay tour={TOURS[key]} index={index} setIndex={setIndex} onClose={close} />}
    </TourCtx.Provider>
  );
}

/** Ticks itself once the reader has done what the step asks (checked a few times a second). */
function TaskCheck({ task }) {
  const check = () => { try { return !!task.done(); } catch { return false; } };
  const [done, setDone] = useState(check);
  useEffect(() => {
    if (done) return undefined;
    const t = setInterval(() => { if (check()) setDone(true); }, 250);
    return () => clearInterval(t);
  }, [task, done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`tour-task${done ? ' done' : ''}`} role="status">
      <span className="tour-task-box" aria-hidden="true">
        {done && <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </span>
      <span><b>{done ? 'Done. ' : 'Try it: '}</b>{task.text}</span>
    </div>
  );
}

function useTargetRect(selector, active) {
  const [rect, setRect] = useState(null);
  useLayoutEffect(() => {
    if (!active) return undefined;
    let raf;
    let last = '';
    const el = selector ? document.querySelector(selector) : null;
    if (el) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Short sections: centre them. Tall sections: align their top so nothing is cut off.
      const tall = el.getBoundingClientRect().height > window.innerHeight * 0.55;
      el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
    // Track the element every frame (follows smooth scrolling, resizes and late-loading content).
    const tick = () => {
      // A selector may match several elements (e.g. a row of KPI tiles): spotlight their combined box.
      const nodes = selector ? [...document.querySelectorAll(selector)] : [];
      const rs = nodes.map((n) => n.getBoundingClientRect()).filter((b) => b.width || b.height);
      const r = rs.length ? (() => {
        const l = Math.min(...rs.map((b) => b.left)), t = Math.min(...rs.map((b) => b.top));
        const rr = Math.max(...rs.map((b) => b.right)), bb = Math.max(...rs.map((b) => b.bottom));
        return { left: l, top: t, width: rr - l, height: bb - t };
      })() : null;
      const next = r ? `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}` : 'none';
      if (next !== last) { last = next; setRect(r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [selector, active]);
  return rect;
}

function TourOverlay({ tour, index, setIndex, onClose }) {
  // Only keep steps whose target exists right now (or centred steps with no target).
  const [steps] = useState(() => tour.steps.filter((s) =>
    !s.target || document.querySelector(s.target)));
  const [autoOff, setAutoOff] = useState(() => !autoGuidesOn());
  const step = steps[Math.min(index, steps.length - 1)];
  const rect = useTargetRect(step?.target, true);
  const nextBtn = useRef(null);
  const cardRef = useRef(null);
  const drag = useRef(null);
  // Where the user dragged the card (null = automatic placement). Kept across steps until reset.
  const [manual, setManual] = useState(null);
  const [dragging, setDragging] = useState(false);
  const last = index >= steps.length - 1;
  const go = (d) => setIndex((i) => Math.max(0, Math.min(steps.length - 1, i + d)));

  useEffect(() => { nextBtn.current?.focus({ preventScroll: true }); }, [index]);
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return; // form fields keep their arrow keys (hands-on steps)
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') { e.preventDefault(); last ? onClose() : go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!step) return null;
  // Visible area (clientWidth ignores scrollbars and any accidental horizontal overflow).
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const centred = !step.target || !rect;
  const phone = vw < 640;
  const cardW = phone ? vw - 24 : Math.min(CARD_W, vw - 32);

  // Card placement: below the target if it fits, otherwise above, otherwise over the target's lower part.
  let cx = (vw - cardW) / 2;
  let cy = vh / 2 - 120;
  if (phone) {
    // Phones: full-width card docked at the bottom (above the tab bar), or at the top when the
    // highlighted section sits in the lower half of the screen, so it never covers what it explains.
    const h = cardRef.current?.offsetHeight ?? 260;
    const lower = !centred && rect.y + rect.h / 2 > vh / 2;
    cx = 12;
    cy = lower ? 12 : vh - h - 84;
  } else if (!centred) {
    // Try below, above, right, left of the target, in that order; fall back to the bottom-right corner.
    const CARD_H = cardRef.current?.offsetHeight ?? 300, GAP = PAD + 14;
    const clampX = (x) => Math.max(16, Math.min(vw - cardW - 16, x));
    const clampY = (y) => Math.max(16, Math.min(vh - CARD_H - 16, y));
    if (rect.y + rect.h + GAP + CARD_H < vh) { cx = clampX(rect.x + rect.w / 2 - cardW / 2); cy = rect.y + rect.h + GAP; }
    else if (rect.y - GAP - CARD_H > 0) { cx = clampX(rect.x + rect.w / 2 - cardW / 2); cy = rect.y - GAP - CARD_H; }
    else if (rect.x + rect.w + GAP + cardW < vw - 8) { cx = rect.x + rect.w + GAP; cy = clampY(rect.y + 12); }
    else if (rect.x - GAP - cardW > 8) { cx = rect.x - GAP - cardW; cy = clampY(rect.y + 12); }
    else { cx = vw - cardW - 16; cy = vh - CARD_H - 16; }
  }

  // ---- dragging: press and hold anywhere on the card (except buttons), move, release ----
  const clampPos = (x, y) => {
    const h = cardRef.current?.offsetHeight ?? 260;
    return { x: Math.max(8, Math.min(vw - cardW - 8, x)), y: Math.max(8, Math.min(vh - h - 8, y)) };
  };
  const pos = manual ? clampPos(manual.x, manual.y) : { x: cx, y: cy };
  const onPointerDown = (e) => {
    if (e.button !== 0 || e.target.closest('button, label, input, a')) return; // controls keep working normally
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is a nicety; dragging still works */ }
    drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
    setDragging(true);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const d = drag.current;
    setManual(clampPos(d.x + e.clientX - d.px, d.y + e.clientY - d.py)); // 1:1 with the pointer, no easing
  };
  const endDrag = () => { drag.current = null; setDragging(false); };

  const spot = centred
    ? { transform: `translate(${vw / 2}px, ${vh / 2}px)`, width: 0, height: 0, opacity: 0 }
    : { transform: `translate(${rect.x - PAD}px, ${rect.y - PAD}px)`, width: rect.w + PAD * 2, height: rect.h + PAD * 2, opacity: 1 };

  return (
    <div className="tour-root" aria-live="polite">
      <div className={`tour-dim${centred ? ' full' : ''}`} />
      <div className="tour-spot" style={spot} aria-hidden="true" />
      <div ref={cardRef} className={`tour-card${dragging ? ' dragging' : ''}`} role="dialog" aria-modal="false" aria-labelledby="tour-title"
        style={{ width: cardW, transform: `translate(${pos.x}px, ${pos.y}px)` }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
        onDoubleClick={(e) => { if (!e.target.closest('button')) setManual(null); }}>
        <div className="tour-card-inner" key={index}>
          <div className="tour-meta">
            <span className="tour-grip-label">
              <svg className="tour-grip" viewBox="0 0 10 16" width="9" height="14" aria-hidden="true">
                {[2, 8].map((x) => [2, 8, 14].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />))}
              </svg>
              {tour.title} guide
            </span>
            <span className="tnum">{index + 1} / {steps.length}</span>
          </div>
          <h2 id="tour-title" className="tour-title">{step.title}</h2>
          <p className="tour-body">{step.body}</p>
          {step.why && <p className="tour-why"><b>Why it matters</b>{step.why}</p>}
          {step.tip && <p className="tour-tip"><b>Tip</b>{step.tip}</p>}
          {step.task && <TaskCheck key={index} task={step.task} />}
          {index === 0 && (
            <label className="tour-auto">
              <input type="checkbox" checked={autoOff} onChange={(e) => {
                setAutoOff(e.target.checked);
                localStorage.setItem(AUTO_KEY, e.target.checked ? 'off' : 'on');
              }} />
              Don’t open guides by themselves
            </label>
          )}
        </div>
        <div className="tour-foot">
          <div className="tour-dots" aria-hidden="true">
            {steps.map((_, i) => <span key={i} className={i === index ? 'on' : i < index ? 'done' : ''} />)}
          </div>
          <div className="tour-btns">
            {index > 0 && <button type="button" className="btn tour-btn" onClick={() => go(-1)}>Back</button>}
            <button type="button" ref={nextBtn} className="btn primary tour-btn" onClick={() => (last ? onClose() : go(1))}>
              {last ? 'Done' : index === 0 ? 'Start' : 'Next'}
            </button>
          </div>
        </div>
        <button type="button" className="tour-close" aria-label="Close guide" onClick={() => onClose()}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </div>
  );
}

/** Floating "Page guide" button shown on every page that has a tour. */
export function TourButton() {
  const { start, available } = useTour();
  if (!available) return null;
  return (
    <button type="button" className="tour-launch" onClick={start} aria-label="Open the guide for this page">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01" />
      </svg>
      <span>Page guide</span>
    </button>
  );
}
