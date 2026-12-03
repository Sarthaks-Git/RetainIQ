// A jargon word with a dotted underline. Hover (mouse), focus (keyboard) or tap (touch) shows a plain-language
// definition with a link to the full explanation on the Learn page.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { GLOSSARY } from './glossary.js';

const W = 300;

export function Term({ k, children }) {
  const g = GLOSSARY[k];
  const id = useId();
  const btn = useRef(null);
  const pop = useRef(null);
  const hideTimer = useRef();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const show = () => { clearTimeout(hideTimer.current); setOpen(true); };
  const hideSoon = () => { clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setOpen(false), 160); };

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const w = Math.min(W, vw - 24);
    const h = pop.current?.offsetHeight ?? 160;
    const below = r.bottom + 8 + h < window.innerHeight || r.top - 8 - h < 0;
    setPos({ w, left: Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2)), top: below ? r.bottom + 8 : r.top - 8 - h });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const onDown = (e) => { if (!btn.current?.contains(e.target) && !pop.current?.contains(e.target)) setOpen(false); };
    const onScroll = () => setOpen(false);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [open]);

  if (!g) return children;
  const fine = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  return (
    <>
      <button type="button" ref={btn} className="term" aria-describedby={open ? id : undefined} aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}
        onMouseEnter={fine ? show : undefined} onMouseLeave={fine ? hideSoon : undefined}
        onFocus={show} onBlur={hideSoon}>
        {children ?? g.term}
      </button>
      {open && createPortal(
        <div ref={pop} id={id} role="tooltip" className="term-pop"
          style={{ width: pos?.w ?? W, transform: `translate(${pos?.left ?? -9999}px, ${pos?.top ?? 0}px)` }}
          onMouseEnter={fine ? show : undefined} onMouseLeave={fine ? hideSoon : undefined}>
          <b className="term-pop-title">{g.term}</b>
          <p>{g.short}</p>
          {g.example && <p className="term-pop-ex">{g.example}</p>}
          <Link to={`/learn#${k}`} onClick={() => setOpen(false)} onFocus={show} onBlur={hideSoon}>Read the full explanation</Link>
        </div>,
        document.body,
      )}
    </>
  );
}
