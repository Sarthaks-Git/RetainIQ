// Motion helpers: number tweening, "sticky" data so the UI never collapses while new data loads,
// and a reduced-motion check. Kept tiny and dependency-free.
import { useEffect, useRef, useState } from 'react';

const DATA_MS = 420; // must match --dur-data in app.css

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

// Same curve as --ease-in-out (cubic-bezier(0.77, 0, 0.175, 1)) is hard to evaluate per frame;
// an easeInOutCubic is visually equivalent for a number counting from A to B.
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Animate a number from its previous value to the new one. Retargets smoothly if it changes mid-flight. */
export function useTween(value, duration = DATA_MS) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const current = useRef(value);
  const raf = useRef();

  useEffect(() => {
    if (value == null || Number.isNaN(value)) { setShown(value); current.current = value; return undefined; }
    if (prefersReducedMotion() || current.current == null) { setShown(value); current.current = value; return undefined; }
    from.current = current.current;                 // start from wherever the number is right now
    const start = performance.now();
    cancelAnimationFrame(raf.current);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const v = from.current + (value - from.current) * easeInOut(t);
      current.current = v;
      setShown(v);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);

  return shown;
}

/** Renders a number that counts to its new value. `format` turns the in-between number into text. */
export function AnimatedNumber({ value, format = (v) => String(Math.round(v)) }) {
  const v = useTween(value);
  return <span className="tnum">{v == null ? '–' : format(v)}</span>;
}

/** Keep the last defined value, so a refetch or a new mutation never blanks the screen. */
export function useSticky(value) {
  const last = useRef(value);
  if (value !== undefined) last.current = value;
  return last.current;
}
