// Pure, dependency-free analytics used by the API routes (and unit-tested in test/).
// Every function takes plain customer objects as stored in MongoDB.

export const OFFERS = ['Discount', 'Call', 'Loyalty perk'];
export const SEGMENTS = ['Persuadable', 'Sure Thing', 'Sleeping Dog', 'Lost Cause'];
export const DEFAULT_COST = { Discount: 15, Call: 5, 'Loyalty perk': 8 };

const sum = (a) => a.reduce((s, x) => s + x, 0);
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/** numpy.quantile with linear interpolation (matches pandas .quantile used in M5). */
export function quantile(values, q) {
  const s = [...values].sort((a, b) => a - b);
  if (!s.length) return NaN;
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function countBy(items, fn, keys = []) {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const it of items) out[fn(it)] = (out[fn(it)] || 0) + 1;
  return out;
}

/** Offer rule from M5: price-sensitive month-to-month -> Discount, else month-to-month or new -> Call, else Loyalty perk. */
export function chooseOffer(f) {
  const m2m = f.contract === 'Month-to-month';
  if (m2m && f.monthly_charges > 70) return 'Discount';
  if (m2m || f.tenure_months <= 12) return 'Call';
  return 'Loyalty perk';
}

/** True effect of the offer, averaged per predicted-uplift decile (1 = lowest uplift). */
export function upliftDeciles(customers) {
  const s = [...customers].sort((a, b) => a.score.uplift - b.score.uplift);
  const n = s.length;
  return Array.from({ length: 10 }, (_, d) => {
    const part = s.slice(Math.floor((d * n) / 10), Math.floor(((d + 1) * n) / 10));
    return {
      decile: d + 1,
      trueEffect: part.length ? round(sum(part.map((c) => c.truth.effect)) / part.length, 3) : 0,
      predictedUplift: part.length ? round(sum(part.map((c) => c.score.uplift)) / part.length, 3) : 0,
      n: part.length,
    };
  });
}

/** Evaluate a targeting mask on the simulated truth: benefit = true effect x dataset CLV (as in M5). */
export function evaluatePolicy(label, customers, mask, costs) {
  let spend = 0, benefit = 0, n = 0, harmed = 0;
  customers.forEach((c, i) => {
    if (!mask[i]) return;
    n += 1;
    spend += costs[i];
    benefit += c.truth.effect * c.actual.clv;
    if (c.truth.segment === 'Sleeping Dog') harmed += 1;
  });
  return { policy: label, customers: n, spend: round(spend), trueBenefit: round(benefit), net: round(benefit - spend),
    roi: round((benefit - spend) / Math.max(spend, 1)), sleepingDogsHit: harmed };
}

export function comparePolicies(customers, targetedMask, targetedCosts, flatCost = 15) {
  const n = customers.length;
  const nT = targetedMask.filter(Boolean).length;
  const byRisk = customers.map((c, i) => [c.score.churn_prob, i]).sort((a, b) => b[0] - a[0]).slice(0, nT);
  const riskMask = new Array(n).fill(false);
  byRisk.forEach(([, i]) => { riskMask[i] = true; });
  return [
    evaluatePolicy(`Blanket ($${flatCost} discount to everyone)`, customers, new Array(n).fill(true), new Array(n).fill(flatCost)),
    evaluatePolicy(`Top-risk only (same N, $${flatCost})`, customers, riskMask, new Array(n).fill(flatCost)),
    evaluatePolicy('RetainIQ targeted', customers, targetedMask, targetedCosts),
  ];
}

/** KPI block from per-customer decisions. */
export function kpis(customers, decisions) {
  const targeted = decisions.filter((d) => OFFERS.includes(d.action));
  const spend = sum(targeted.map((d) => d.cost));
  const net = sum(targeted.map((d) => d.exp_net));
  const benefit = sum(targeted.map((d) => d.exp_benefit));
  const hasActual = customers.every((c) => c.actual && c.actual.churned !== undefined);
  return {
    customers: customers.length,
    predictedChurnRate: round(sum(customers.map((c) => c.score.churn_prob)) / customers.length, 4),
    actualChurnRate: hasActual ? round(sum(customers.map((c) => c.actual.churned)) / customers.length, 4) : null,
    revenueAtRisk: round(sum(customers.map((c) => c.score.clv * c.score.churn_prob))),
    targeted: targeted.length,
    spend: round(spend),
    expectedBenefit: round(benefit),
    expectedNet: round(net),
    roi: round(net / Math.max(spend, 1), 1),
  };
}

/** Dashboard summary from the decisions stored at seed time (frozen M5 config). */
export function summarize(customers, topN = 8) {
  const decisions = customers.map((c) => c.decision);
  const mask = decisions.map((d) => OFFERS.includes(d.action));
  return {
    kpis: kpis(customers, decisions),
    segments: countBy(customers, (c) => c.decision.segment, SEGMENTS),
    actions: countBy(customers, (c) => c.decision.action, ['No action', ...OFFERS, 'Do not contact']),
    risk: countBy(customers, (c) => c.score.risk_level, ['High', 'Medium', 'Low']),
    deciles: upliftDeciles(customers),
    policies: comparePolicies(customers, mask, decisions.map((d) => d.cost)),
    top: [...customers].sort((a, b) => b.decision.exp_net - a.decision.exp_net).slice(0, topN).map(brief),
  };
}

export function brief(c) {
  return { customerId: c.customerId, churn_prob: c.score.churn_prob, clv: c.score.clv, uplift: c.score.uplift,
    segment: c.decision.segment, action: c.decision.action, exp_net: c.decision.exp_net,
    reason: c.reasons?.[0] ? `${c.reasons[0].feature} = ${c.reasons[0].value}` : null };
}

/**
 * Campaign planner: re-run the M5 decision rules with user-chosen parameters.
 * params: { costs, topShare, dogShare, churnHigh, budget (null = unlimited), clip }
 */
export function plan(customers, params = {}) {
  const costs = { ...DEFAULT_COST, ...(params.costs || {}) };
  const topShare = params.topShare ?? 0.2;
  const dogShare = params.dogShare ?? 0.07;
  const churnHigh = params.churnHigh ?? 0.5;
  const budget = params.budget == null || params.budget === '' ? null : Number(params.budget);

  const upl = customers.map((c) => c.score.uplift);
  const upliftMin = quantile(upl, 1 - topShare);
  const sleepingDog = quantile(upl, dogShare);

  let decisions = customers.map((c) => {
    const { uplift, churn_prob: p, clv } = c.score;
    const segment = uplift >= upliftMin ? 'Persuadable' : uplift <= sleepingDog ? 'Sleeping Dog'
      : p >= churnHigh ? 'Lost Cause' : 'Sure Thing';
    const offer = chooseOffer(c.features);
    const cost = costs[offer];
    const benefit = uplift * clv;
    return { segment, offer, cost, exp_benefit: benefit, exp_net: benefit - cost, eligible: segment === 'Persuadable' && benefit - cost > 0 };
  });

  // Budget cap: fund eligible customers in order of expected net value until money runs out.
  const order = decisions.map((d, i) => [d.exp_net, i]).filter(([, i]) => decisions[i].eligible).sort((a, b) => b[0] - a[0]);
  const funded = new Set();
  let left = budget ?? Infinity;
  for (const [, i] of order) {
    if (decisions[i].cost <= left) { funded.add(i); left -= decisions[i].cost; }
  }
  decisions = decisions.map((d, i) => {
    const t = funded.has(i);
    return { ...d, action: t ? d.offer : d.segment === 'Sleeping Dog' ? 'Do not contact' : 'No action',
      cost: t ? d.cost : 0, exp_benefit: t ? d.exp_benefit : 0, exp_net: t ? d.exp_net : 0,
      budgetCut: d.eligible && !t };
  });

  const mask = decisions.map((d) => OFFERS.includes(d.action));
  const ranked = customers.map((c, i) => ({ c, d: decisions[i] })).filter((x) => OFFERS.includes(x.d.action))
    .sort((a, b) => b.d.exp_net - a.d.exp_net);

  return {
    params: { costs, topShare, dogShare, churnHigh, budget },
    cutoffs: { upliftMin: round(upliftMin, 4), sleepingDog: round(sleepingDog, 4) },
    kpis: kpis(customers, decisions),
    segments: countBy(decisions, (d) => d.segment, SEGMENTS),
    actions: countBy(decisions, (d) => d.action, ['No action', ...OFFERS, 'Do not contact']),
    cutByBudget: decisions.filter((d) => d.budgetCut).length,
    policies: comparePolicies(customers, mask, decisions.map((d) => d.cost)),
    top: ranked.slice(0, 15).map(({ c, d }) => ({ customerId: c.customerId, churn_prob: c.score.churn_prob, clv: c.score.clv,
      uplift: c.score.uplift, action: d.action, cost: d.cost, exp_net: round(d.exp_net) })),
  };
}

/** Live churn-model evaluation from stored predictions vs actual labels. */
export function churnMetrics(customers) {
  const y = customers.map((c) => c.actual.churned);
  const p = customers.map((c) => c.score.churn_prob);
  const pos = sum(y);
  const neg = y.length - pos;
  // ROC-AUC via rank statistic (average ranks for ties)
  const idx = p.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const ranks = new Array(p.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j += 1;
    for (let k = i; k <= j; k += 1) ranks[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  const rankSumPos = sum(ranks.filter((_, i) => y[i] === 1));
  const auc = (rankSumPos - (pos * (pos + 1)) / 2) / (pos * neg);
  // Average precision (PR-AUC)
  const desc = p.map((v, i) => [v, y[i]]).sort((a, b) => b[0] - a[0]);
  let tp = 0, ap = 0;
  desc.forEach(([, yi], k) => { if (yi) { tp += 1; ap += tp / (k + 1); } });
  ap /= Math.max(pos, 1);
  const brier = sum(p.map((v, i) => (v - y[i]) ** 2)) / p.length;
  const atTop = (share) => {
    const n = Math.floor(p.length * share);
    const hits = sum(desc.slice(0, n).map(([, yi]) => yi));
    return { share, precision: round(hits / n, 3), recall: round(hits / pos, 3), lift: round(hits / n / (pos / p.length), 2) };
  };
  return { n: p.length, baseRate: round(pos / p.length, 4), rocAuc: round(auc, 4), prAuc: round(ap, 4), brier: round(brier, 4),
    topK: [0.05, 0.1, 0.2].map(atTop) };
}
