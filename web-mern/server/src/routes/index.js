import { Router } from 'express';
import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Setting } from '../models/Setting.js';
import { ml } from '../services/ml.js';
import { summarize, plan, churnMetrics, upliftDeciles, OFFERS } from '../services/analytics.js';

export const api = Router();

// Wrap async handlers so thrown errors reach the error middleware.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const SPLITS = { test: { split: 'test' }, train: { split: 'train' }, all: {} };
const splitFilter = (q) => {
  const f = SPLITS[q ?? 'test'];
  if (!f) throw Object.assign(new Error('split must be test, train or all'), { status: 400 });
  return f;
};
const LEAN = { _id: 0, customerId: 1, features: 1, actual: 1, score: 1, decision: 1, truth: 1, reasons: { $slice: 1 } };
// Dashboard needs no features and only the first reason: a smaller projection cuts the all-customers load time.
const DASH = { _id: 0, customerId: 1, actual: 1, score: 1, decision: 1, truth: 1, reasons: { $slice: 1 } };

// ---------- health ----------
api.get('/health', h(async (_req, res) => {
  const mongo = mongoose.connection.readyState === 1;
  let mlStatus = 'down';
  try { mlStatus = (await ml.health()).status; } catch { /* reported below */ }
  const customers = mongo ? await Customer.estimatedDocumentCount() : 0;
  res.json({ api: 'ok', mongo: mongo ? 'ok' : 'down', ml: mlStatus, customers });
}));

// ---------- dashboard ----------
// Scores only change when the database is re-seeded, so summaries are cached in memory for 5 minutes.
const cache = new Map();
const TTL = 5 * 60 * 1000;
api.get('/dashboard', h(async (req, res) => {
  const split = req.query.split ?? 'test';
  const filter = splitFilter(split);
  const hit = cache.get(split);
  if (hit && Date.now() - hit.at < TTL) return res.set('X-Cache', 'HIT').json(hit.body);
  const docs = await Customer.find(filter, DASH).lean();
  if (!docs.length) return res.status(404).json({ error: 'No customers in database: run the seed first.' });
  const config = await Setting.findOne({ key: 'pipeline_config' }).lean();
  const body = { split, config: config?.value ?? null, ...summarize(docs) };
  cache.set(split, { at: Date.now(), body });
  res.set('X-Cache', 'MISS').json(body);
}));

// ---------- customers list ----------
const SORTS = { exp_net: 'decision.exp_net', churn_prob: 'score.churn_prob', clv: 'score.clv', uplift: 'score.uplift', id: 'customerId' };
api.get('/customers', h(async (req, res) => {
  const { segment, action, risk, contract, search, sort = 'exp_net', order = 'desc' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const q = { ...splitFilter(req.query.split) };
  if (segment) q['decision.segment'] = segment;
  if (action) q['decision.action'] = action === 'Targeted' ? { $in: OFFERS } : action;
  if (risk) q['score.risk_level'] = risk;
  if (contract) q['features.contract'] = contract;
  if (search) q.customerId = { $regex: '^' + search.trim().replace(/[^A-Za-z0-9-]/g, ''), $options: 'i' };
  if (!SORTS[sort]) return res.status(400).json({ error: `sort must be one of ${Object.keys(SORTS).join(', ')}` });

  const [items, total] = await Promise.all([
    Customer.find(q, { _id: 0, customerId: 1, 'features.contract': 1, 'features.tenure_months': 1, 'features.monthly_charges': 1,
      score: 1, decision: 1, reasons: { $slice: 1 } })
      .sort({ [SORTS[sort]]: order === 'asc' ? 1 : -1, customerId: 1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    Customer.countDocuments(q),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit), limit });
}));

// ---------- customer detail ----------
api.get('/customers/:id', h(async (req, res) => {
  const c = await Customer.findOne({ customerId: req.params.id }, { _id: 0 }).lean();
  if (!c) return res.status(404).json({ error: `Customer ${req.params.id} not found` });
  res.json(c);
}));

// ---------- live scoring / what-if (proxied to Python) ----------
api.post('/score', h(async (req, res) => {
  const { features } = req.body ?? {};
  if (!features || typeof features !== 'object') return res.status(400).json({ error: 'Body must be { features: {...} }' });
  const out = await ml.score([features], true);
  res.json({ result: out.results[0], ms: out.ms });
}));

// ---------- campaign planner (pure JS over stored scores) ----------
api.post('/planner', h(async (req, res) => {
  const docs = await Customer.find(splitFilter(req.body?.split), LEAN).lean();
  const p = req.body ?? {};
  const bad = ['topShare', 'dogShare', 'churnHigh'].find((k) => p[k] != null && !(p[k] >= 0 && p[k] <= 1));
  if (bad) return res.status(400).json({ error: `${bad} must be between 0 and 1` });
  res.json(plan(docs, p));
}));

// ---------- model info: metadata from Python + live evaluation from MongoDB ----------
api.get('/models', h(async (_req, res) => {
  const test = await Customer.find({ split: 'test' }, LEAN).lean();
  let meta = null;
  try { meta = await ml.meta(); } catch { /* ML down: still return the live metrics */ }
  res.json({ meta, churnEval: churnMetrics(test), uplift: upliftDeciles(test) });
}));
