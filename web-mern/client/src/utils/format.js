export const money = (n, { compact = false } = {}) => {
  if (n == null || Number.isNaN(n)) return '–';
  if (compact) {
    const a = Math.abs(n);
    if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
    if (a >= 1e3) return `$${Math.round(n / 1e3)}k`;
  }
  return `$${Math.round(n).toLocaleString('en-US')}`;
};
export const pct = (x, d = 1) => (x == null ? '–' : `${(x * 100).toFixed(d)}%`);
export const num = (x, d = 0) => (x == null ? '–' : Number(x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const signed = (x, d = 2) => (x == null ? '–' : `${x > 0 ? '+' : ''}${x.toFixed(d)}`);
export const label = (f) => f.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export const cls = (s) => String(s).replace(/\s+/g, '-');
