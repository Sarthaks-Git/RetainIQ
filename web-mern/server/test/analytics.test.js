import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quantile, chooseOffer, plan, churnMetrics, upliftDeciles, comparePolicies } from '../src/services/analytics.js';

const mk = (id, { uplift, p, clv = 1000, contract = 'Month-to-month', monthly = 80, tenure = 3, effect = 0, seg = 'Sure Thing', churned = 0 }) => ({
  customerId: id,
  features: { contract, monthly_charges: monthly, tenure_months: tenure },
  score: { uplift, churn_prob: p, clv },
  actual: { churned, clv },
  truth: { effect, segment: seg },
});

test('quantile matches numpy linear interpolation', () => {
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(quantile([10, 0, 5], 0), 0);
  assert.equal(quantile([10, 0, 5], 1), 10);
  assert.ok(Math.abs(quantile([1, 2, 3, 4, 5], 0.8) - 4.2) < 1e-12);
});

test('offer rules follow M5', () => {
  assert.equal(chooseOffer({ contract: 'Month-to-month', monthly_charges: 90, tenure_months: 40 }), 'Discount');
  assert.equal(chooseOffer({ contract: 'Month-to-month', monthly_charges: 50, tenure_months: 40 }), 'Call');
  assert.equal(chooseOffer({ contract: 'Two year', monthly_charges: 90, tenure_months: 6 }), 'Call');
  assert.equal(chooseOffer({ contract: 'Two year', monthly_charges: 90, tenure_months: 30 }), 'Loyalty perk');
});

test('planner segments by uplift percentile and respects budget', () => {
  const cs = Array.from({ length: 10 }, (_, i) => mk(`c${i}`, { uplift: i / 10 - 0.2, p: 0.6 }));
  const r = plan(cs, { topShare: 0.2, dogShare: 0.1 });
  assert.equal(r.segments.Persuadable, 2);
  assert.equal(r.segments['Sleeping Dog'], 1);
  assert.equal(r.kpis.targeted, 2);                 // both persuadables have positive net value
  const capped = plan(cs, { topShare: 0.2, dogShare: 0.1, budget: 15 });
  assert.equal(capped.kpis.targeted, 1);            // $15 budget funds exactly one $15 discount
  assert.equal(capped.cutByBudget, 1);
  assert.equal(capped.top[0].customerId, 'c9');     // highest expected net funded first
});

test('churn metrics: perfect ranking gives AUC 1', () => {
  const cs = [0.1, 0.2, 0.8, 0.9].map((p, i) => mk(`m${i}`, { uplift: 0, p, churned: p > 0.5 ? 1 : 0 }));
  const m = churnMetrics(cs);
  assert.equal(m.rocAuc, 1);
  assert.equal(m.prAuc, 1);
});

test('deciles cover every customer once', () => {
  const cs = Array.from({ length: 23 }, (_, i) => mk(`d${i}`, { uplift: Math.sin(i), p: 0.3, effect: i % 2 }));
  assert.equal(upliftDeciles(cs).reduce((s, d) => s + d.n, 0), 23);
});

test('policy comparison counts sleeping dogs hit', () => {
  const cs = [mk('a', { uplift: 0, p: 0.9, effect: -1, seg: 'Sleeping Dog' }), mk('b', { uplift: 0, p: 0.1, effect: 1, seg: 'Persuadable' })];
  const [blanket, risk, ours] = comparePolicies(cs, [false, true], [0, 5]);
  assert.equal(blanket.sleepingDogsHit, 1);
  assert.equal(risk.sleepingDogsHit, 1);
  assert.equal(ours.sleepingDogsHit, 0);
  assert.equal(ours.net, 1000 - 5);
});
