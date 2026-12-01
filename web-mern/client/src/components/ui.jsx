import { cls } from '../utils/format.js';
import { AnimatedNumber } from './motion.jsx';

export function PageHead({ eyebrow, title, children }) {
  return (
    <header className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="title">{title}</h1>
      </div>
      {children && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>{children}</div>}
    </header>
  );
}

export function Tile({ title, aside, className = '', children, ...rest }) {
  return (
    <section className={`tile ${className}`} {...rest}>
      {(title || aside) && (
        <div className="tile-head">
          {title && <h2 className="tile-title">{title}</h2>}
          {aside && <span className="note" style={{ color: 'inherit', opacity: 0.8 }}>{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

/** KPI tile. Pass `num` + `format` to get a value that counts smoothly to each new number. */
export function Kpi({ label, value, num, format, sub, className = '', xl, ...rest }) {
  return (
    <Tile className={className} {...rest}>
      <span className="kpi-label">{label}</span>
      <span className={`kpi-value${xl ? ' xl' : ''}`}>{num !== undefined ? <AnimatedNumber value={num} format={format} /> : value}</span>
      {sub && <span className="kpi-sub muted">{sub}</span>}
    </Tile>
  );
}

export const SegmentBadge = ({ segment }) => <span className={`badge ${cls(segment)}`}>{segment}</span>;

export function ActionBadge({ action }) {
  const k = action === 'Do not contact' ? 'do-not-contact' : action === 'No action' ? 'none' : '';
  return <span className={`badge action ${k}`}>{action}</span>;
}

export function SplitToggle({ value, onChange }) {
  const opts = [['test', 'Test set'], ['all', 'All customers']];
  return (
    <div className="seg" role="group" aria-label="Which customers">
      {opts.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{t}</button>
      ))}
    </div>
  );
}

export const Loading = ({ rows = 2 }) => (
  <div className="bento" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows * 2 }, (_, i) => <div key={i} className={`skeleton ${i === 0 ? 'span-2' : ''}`} />)}
  </div>
);

export const ErrorBox = ({ error, retry }) => (
  <div className="state error" role="alert">
    <b>Something went wrong.</b> {error?.message}
    {retry && <div style={{ marginTop: 10 }}><button className="btn" onClick={retry}>Try again</button></div>}
  </div>
);

export const Empty = ({ children }) => <div className="state">{children}</div>;

/** Catches render errors in a page so one broken page never blanks the whole app. */
import { Component } from 'react';
export class PageErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (this.state.error) return <ErrorBox error={this.state.error} retry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}
