// App-styled dropdown that replaces the browser's native <select> menu.
// Accessible "select-only combobox" pattern: a button that opens a listbox.
// Keyboard: ↑/↓ or Alt+↓ open and move, Home/End, Enter/Space choose, Esc closes, typing jumps to a match.
// Put it inside <label className="field">Text<Select …/></label>: clicking the label text opens it and names it.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const norm = (o) => (typeof o === 'object' ? o : { value: o, label: o });

export function Select({ value, onChange, options, disabled, className = '', 'aria-label': ariaLabel, 'data-field': dataField, placeholder = 'Choose…' }) {
  const opts = options.map(norm);
  const id = useId();
  const btn = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const current = opts.find((o) => o.value === value);

  const openList = (at) => {
    if (disabled) return;
    setActive(at ?? Math.max(0, opts.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (i) => {
    const o = opts[i];
    setOpen(false);
    btn.current?.focus();
    if (o && o.value !== value) onChange(o.value);
  };

  // Position under the button (or above it when there is no room), clamped to the screen.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current.getBoundingClientRect();
      const el = list.current;
      // Full height of the options (+ the 2px borders), capped so long lists scroll.
      const content = Math.min((el ? el.scrollHeight + 4 : 280), 320);
      const roomBelow = window.innerHeight - r.bottom - 14;
      const roomAbove = r.top - 14;
      const below = content <= roomBelow || roomBelow >= roomAbove;
      const h = Math.min(content, below ? roomBelow : roomAbove);
      const width = Math.max(r.width, 160);
      const left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - width - 8));
      setPos({ left, top: below ? r.bottom + 6 : r.top - 6 - h, width, maxH: h });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);

  useEffect(() => { // keep the highlighted option in view
    if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const onKeyDown = (e) => {
    const last = opts.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (e.key === 'Tab') setOpen(false);
    else if (e.key.length === 1) { // type to jump
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
      const i = opts.findIndex((o) => String(o.label).toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <>
      <button ref={btn} type="button" role="combobox" className={`select ${className}`} value={value ?? ''} data-field={dataField}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={ariaLabel}
        aria-activedescendant={open ? `${id}-${active}` : undefined} disabled={disabled}
        onClick={(e) => { e.preventDefault(); open ? setOpen(false) : openList(); }} onKeyDown={onKeyDown}>
        <span className={`select-value${current ? '' : ' placeholder'}`}>{current ? current.label : placeholder}</span>
        <svg className="select-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && createPortal(
        <ul ref={list} id={id} role="listbox" className="select-list" tabIndex={-1}
          style={{ left: pos?.left ?? -9999, top: pos?.top ?? 0, minWidth: pos?.width, maxHeight: pos?.maxH }}>
          {opts.map((o, i) => (
            <li key={String(o.value)} id={`${id}-${i}`} data-i={i} role="option" aria-selected={o.value === value}
              className={`select-opt${i === active ? ' active' : ''}${o.value === value ? ' chosen' : ''}`}
              onPointerEnter={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(i)}>
              <span>{o.label}</span>
              {o.value === value && <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  );
}
