// Thin client for the Python ML service. The browser never talks to Python directly.
const ML_URL = process.env.ML_URL || 'http://127.0.0.1:8000';

export class MLUnavailableError extends Error {
  constructor(msg) {
    super(msg);
    this.status = 503;
  }
}

async function call(path, { method = 'GET', body, timeoutMs = 20000 } = {}) {
  let res;
  try {
    res = await fetch(ML_URL + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw new MLUnavailableError(`ML service unreachable at ${ML_URL} (${err.name})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(typeof data.detail === 'string' ? data.detail : 'ML service rejected the request');
    e.status = res.status === 422 ? 422 : 502;
    e.details = data.detail;
    throw e;
  }
  return data;
}

export const ml = {
  health: () => call('/health', { timeoutMs: 3000 }),
  meta: () => call('/meta'),
  score: (customers, reasons = true) => call('/score', { method: 'POST', body: { customers, reasons } }),
};
