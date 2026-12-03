// "About this page": the question the page answers, who it is for, how to use it, and key words.
// Closed by default; once someone opens or closes it, that choice is remembered per page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { INTROS } from '../tour/intros.js';
import { useTour } from '../tour/Tour.jsx';
import { Term } from './Term.jsx';
import { GLOSSARY } from './glossary.js';

const KEY = 'retainiq.intro.closed.';

export function PageIntro({ page }) {
  const intro = INTROS[page];
  const { start, available } = useTour();
  const [open, setOpen] = useState(() => localStorage.getItem(KEY + page) === '0');
  if (!intro) return null;
  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem(KEY + page, next ? '0' : '1');
  };

  return (
    <section className={`intro${open ? ' open' : ''}`} aria-label="About this page">
      <button type="button" className="intro-toggle" aria-expanded={open} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M12 16v-5M12 8h.01" />
        </svg>
        <span className="intro-q">{intro.question}</span>
        <span className="intro-chev" aria-hidden="true">{open ? 'Hide' : 'About this page'}</span>
      </button>
      {open && (
        <div className="intro-body">
          <div>
            <h3>Who uses it</h3>
            <p>{intro.who}</p>
          </div>
          <div>
            <h3>How to use it</h3>
            <ol>{intro.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div>
            {intro.terms.length > 0 && (
              <>
                <h3>Words to know</h3>
                <p className="intro-terms">{intro.terms.map((t) => <Term key={t} k={t}>{GLOSSARY[t].term}</Term>)}</p>
              </>
            )}
            <div className="intro-actions">
              {available && <button type="button" className="btn primary" onClick={start}>Take the guided tour</button>}
              <Link className="btn" to="/learn">Learn the basics</Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
